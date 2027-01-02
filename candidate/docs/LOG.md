# Log of everything tried

Every experiment: what was expected, what happened, the 95% interval, keep or drop. Failures included. Times are UTC.
Machine: 4 Xeon vCPUs with AMX, 15 GB, no GPU. "Simulator" is `lab/` (`cl`), 100 search steps a move unless said, so no result here depends on the clock.

## Dec 26: phase 1

### Setup proof
Metagross's network n122 against Salamence v1.1's network and search, 100 steps each, seed 62, 300 pairs, development teams, its own bench (`panel`, commit 5e12f1177).
On record: 49.5% drawing its moves, 50.7% playing the likeliest.

### Lever tests, written down before they run
All are matches of one player with a lever against itself without it: network n122, likeliest move, 100 steps, both games of a pair from the same random fours,
development teams, 600 games, seed 701. They rank levers; they decide nothing about play. **How they are read:** a lever whose *full* oracle gives under +3 points is
closed. A lever stays open only if information as good as a real predictor's (not the oracle's) gives +3 or more; that is looked up on the curve, not assumed.

| Test | Information given | I expect | What a real predictor manages (already measured in the repository) |
|---|---|---|---|
| `tell=Q` | their coming move, right with chance Q, otherwise a draw from the network's first guess | 100%: about 75-80; 25%: 55-58; 10%: 51-53 | a model of the ladder's regulars gains 0.26 nats a turn over a general one (Salamence log); naming the person 0.05 (Dragonite log) |
| `menu` | their real choice is always on our menu | 51 | - |
| wider menus | 32 x 28 instead of 16 x 14 at the same steps | 50 | - |
| `late` | 1,600 steps once five or fewer Pokémon are left | 51-52 | reachable in full: it costs only time |
| 1,600 steps everywhere | | 55-58 | reachable in full at 2 s |
| `roll` | positions judged by 32 played-out games, one turn ahead, 8 x 8 menus, against the network's value | 55-60 | the ceiling of a better judge with this policy |
| `sets=Q`, `back=Q` | closed sheets: their hidden sets known for a share Q of their Pokémon, their back two known in a share Q of games | all known: 60-62; sets 0.3: 53 | item right 0.60 to 0.70 by whole-team guessing; 0.76 / 0.90 / 0.98 after 0 / 1-4 / 5-19 meetings (Dragonite log) |
| `blind=T` | the search answers in part an opponent that cannot see our sets | 51-52 | reachable in full |
| `plan=Q` | own previews: their four and leads, right with chance Q | 100%: 57; 25%: 52 | first guess right 22-30% against regulars, 5% against strangers (Tyranitar) |
| exploiter against Salamence | the best responder that asks *Metagross's* search what it would do in the other seat | 48-52 | reachable in full |

*Times: until 09:59 UTC I wrote headings by feel, up to ten minutes fast. They were corrected to the commit times; from then on a script writes them from the clock.*

## Dec 26, 07:21 UTC: twins, with and without the hidden information (written before it ran)

**Question.** Does a network trained by results on only what a player can know beat its twin trained with everything in view, at a closed table?

**Setup.** Both start from n122's weights and learn by self-play of the bare network, no search (PPO, `lab/train_pg.py`): 240 rounds of 2,000 games, two passes each, same seeds, same learning settings, one core each at the same time. The only difference is the view:
- twin I sees the information state: its own side, what has been shown, and the likeliest set that fits it, with half-marks for what is unseen;
- twin O sees both teams in full. At a closed table it averages its answer over six guesses, the way our engines do today.

Both take the back two as known, so the test covers hidden items, moves and abilities only.

**What I expect.** I wins 52-53% against O. Hidden items and moves cost the bare network only 2-4 points in all (n122 on six guesses 47.8% ± 3.3 against n122 told everything), so more than that would surprise me.

**Rule.** 10,000 games, sides swapped.
- Keep the lever open if I scores 52% or more with the interval above 50%.
- Close it as too small if the upper end is under 52%.
- Also reported: each twin against n122 on six guesses, and O against n122 with everything in view, to show both really learned.
- A gain here is only a lead: the bare network is far weaker than the engine with search, so the next step would be the same test with search on.

### Result so far: what telling the engine the opponent's move is worth, at full trust (Dec 26, 07:22 UTC)

600 games each, seed 701, both sides n122 at 100 steps. "Nats" is how much likelier the signal made the choice that came.

| Signal | Nats a turn | First guess right | Score |
|---|---|---|---|
| none (answers its own model of us as if it were certain) | 0.00 | 32% | **41.3% +- 3.3** |
| right 1 time in 10 | 0.06 | 33% | 44.8% +- 3.3 |
| right 1 time in 4 | 0.21 | 41% | 49.0% +- 3.4 |
| right 1 time in 2 | 0.65 | 61% | 60.5% +- 3.5 |
| always right | 2.26 | 100% | 84.0% +- 2.8 |

- Expected 55-58% at 1 in 4 and 51-53% at 1 in 10. **Wrong on both**: full trust in a predictor is a loss until it knows far more than any we have.
- The best real predictor in the repository gains 0.26 nats over a general one. At full trust that is worth nothing (about 50%).
- Half trust runs next (`tell*_t50`). The 79% in the owner's brief is a ceiling nobody can come near: this is the curve to read instead.

### Twins, reading at one third of the training (Dec 26, 07:53 UTC), and a correction

Bare networks, 3,000-5,000 games each. "Draws" plays at random by its own chances, "likeliest" always plays its top move.

| Match | Both draw | Both play the likeliest |
|---|---|---|
| O after 40 rounds v n122, sets open | 65.3% +- 1.2 | 50.1% +- 1.3 |
| O after 80 rounds v n122, sets open | 65.5% +- 1.3 | 48.8% +- 1.4 |
| I after 40 rounds v n122 on six guesses | 63.8% +- 1.2 | |
| I after 80 rounds v n122 on six guesses | | 49.0% +- 1.5 |
| I v O (six guesses), after 40 rounds | 50.1% +- 1.2 | |

- **The 65% is not better play.** n122 drawing its moves scores 29.7% +- 1.4 against n122 at its likeliest; O drawing scores 44.4% +- 1.5. The training made the network
  less random, no stronger. I first read the 65% as a gain in strength and told the owner so; that was wrong and was corrected the same hour.
- With search on (100 steps, likeliest, 600 games, seed 801) against n122: O 48.7% +- 3.2, I 46.0% +- 3.1. **No gain.**
- Bare networks at their likeliest against n122 with 100 steps of search: n122 30.8% +- 3.8, O after 80 rounds 31.0% +- 4.1 (400 games each).
- Hidden information: no difference so far.

### Rules written before their tests (Dec 26, 08:05 UTC)

**Which engine to build from.** Salamence v1.3 (`c281c1019`) against Metagross v0.2 (`7c52c5f27`), which have never met, in real Showdown at full time (2 s a move, 8 s of preview),
Metagross's 100 development teams, 300 pairs with closed and 300 with open sheets (600 games each), seed `base-1`, `match/base.sh`. Each side has its own release's settings. A memory lasts 50 pairs; Salamence has one, Metagross v0.2 has none.
- Metagross becomes the base only if it is ahead over all 1,200 games with the lower end above 50%.
- Otherwise the base is Salamence v1.3, because it already has memory and a model of ladder players, and the version before it (v1.2) is ahead of the newest Dragonite and Tyranitar in matches still running, which Metagross has not met.
  *Corrected 08:10 UTC, before the match started: this line first said that v1.3 itself had beaten the newest two. It has not met them; its final match was against Dragonite v1.7 and Tyranitar v1.6.*
- 1,200 games show a true lead of about 4 points (80% power). A smaller one is not a reason to change this choice.

**Showdown setup.** Salamence v1.2 against Dragonite v1.8, closed sheets, 60 pairs, seed `proof-1`. On record 60.2% +- 2.3 (2,250 games, other teams). The setup passes if there is no fallback, illegal move,
timeout or crash and the interval holds 60.2%. This only shows that the machine and harness are sound; the exact proof is the simulator's (49.5% and 50.7%, reproduced to the digit).

**Real predictors at half trust** (simulator, n122 at 100 steps, likeliest move, 600 games each, seed 701; base matches run on the same games):
| Test | Predictor | Opponent, not one it was fitted on |
|---|---|---|
| `ask_own` | Metagross's own search asked what it would do in the other seat, a quarter of the weight | Salamence v1.1 |
| `habit_sal`, `hl_habit`, `hm_habit` | the opponent's habits, learned from its moves over the whole run and trusted only as far as they have predicted (`habit=0.5`) | Salamence v1.1; a network that copies people; the shared model of ladder players |
| `hm_pred` | the network that copies people, 60% of the weight | the shared model of ladder players (fitted on other games by other means) |
| `ask_copy` | an exact copy of the opponent | Salamence v1.1: the ceiling for carrying copies of known engines |

Reading: kept as a lead only if it gains 3 points or more on the base match with the interval of the paired difference above 0; dropped if the upper end is under 3; anything between is "not shown" and is replayed on seed 702 before it can be ranked first.
I expect: nothing against Salamence from its habits or our own search, 5 to 8 points against the two human-like players, 5 to 8 from the exact copy.

### Results so far (08:07 UTC)
- `menu`, their real choice always on our menu: 50.2% +- 3.2 (600 games). Closed by the rule (under +3), but its upper end is +3.4: **not shown**, not "no effect".
- `sal_mg`, Salamence v1.1's network and search against n122, 100 steps each: 52.7% +- 3.4 (600 games). Not shown.

### Results (08:19 UTC)
- `tell25_t50`, their move told right 1 time in 4 (+0.21 nats a turn), trusted **half**: **48.8% +- 3.4** (600 games). At full trust it was 49.0%. So partial trust doesn't rescue it: between two searching engines,
  information as good as our best real predictor's is worth nothing we can see. Upper end +2.2: closed by the rule for engine-like opponents. The human-like opponents come next.
  `tell10_t50` is taken off the list: it could only show less.
- `all_known`, closed sheets, their sets and back two known against six guesses at them: **60.8% +- 3.4** (600 games; I expected 60-62). The guesses had the item right 59%, an unseen move 73%, the whole set 39% and a back Pokemon 43% of the time.
  That is the ceiling of all hidden-set work: about 11 points. How much of it better guessing can reach is what `sets60` and `blind30` ask.

### Twins, final (Dec 26, 08:32 UTC): both ideas closed at this scale

240 rounds each, 480,000 games and 8.5 million decisions a twin, one core each, 60 and 68 minutes. Bare networks, development teams.

| Match | Drawn | Likeliest | Games |
|---|---|---|---|
| **I (only what a player can know) v O (everything) on six guesses, closed** | **49.1% +- 0.9** | 49.4% +- 0.8 | 10,000 each |
| O v n122, open | 67.5% +- 0.8 | 50.1% +- 0.8 | 10,000 each |
| I v n122 on six guesses, closed | 66.7% +- 1.1 | 49.2% +- 1.1 | 6,000 each |

- **Rule: close if the upper end is under 52%. It is 50.0%. Closed.** I expected 52 to 53% for I and was wrong: with a bare network, training on the hidden-information view is worth nothing, or slightly less than nothing.
- **Learning from results: no gain in strength either.** O started from n122 and after 480,000 games it plays its best move exactly as well as n122 does.
  It did learn to play a drawn mix far better (67.5 against 50), because it became surer of its moves.
- Limits: one small network (64 wide), one learning recipe, one hour, a start from an already searched-for network. This does not show that a hundred million games would fail. It shows no slope to extrapolate from.

### Real predictors against Salamence (Dec 26, 08:37 UTC), first half
Salamence v1.1's network and search, 100 steps, 600 games each, seed 701, half trust. The base (no predictor) scored 47.3% +- 3.4 there with the seats the other way round; its twin run is still playing.

| Predictor | First guess right | Nats a turn | Score |
|---|---|---|---|
| `ask_own`: our own search in the other seat | 34% (28% without) | +0.07 | 49.3% +- 3.4 |
| `ask_copy`: an exact copy of Salamence, asked once with its own dice | 42% | -0.17 | **55.0% +- 3.6** |

- The manager's point holds: **equal accuracy is not equal gain.** The made-up signal that was right 41% of the time gained nothing (48.8%); a copy that is right 42% of the time gains about 6 to 8 points. It is wrong in the ways that matter less, and right where it counts.
- It is a ceiling, not a plan: nobody has a copy of a stranger. It says what carrying our own older engines as models of the other engines could be worth against those engines, at twice the thinking time.
- Interval of that gain, corrected 08:41 UTC: 55.0 against 47.3 is +7.7, roughly [+3, +13] if the two runs are independent, and the base had the seats the other way round. "6 to 8" was too tight.
- `ask_own` ran at a quarter of the weight and `ask_copy` at 0.8, so they differ in weight as well as in predictor. `ask_own8` (our own search at 0.8) is added to the list.
- **Rule, before the replay (rewritten 08:41 UTC on the manager's advice; no game with seed 702 had been played):** seed 702 alone decides, because the copy was picked for looking good on 701. 600 games each, the same team pairs: the base, the copy at 100 steps,
  the copy at 25 steps, and 200 steps with no copy (the same thinking time as the copy). The copy is a lead only if it beats **both** the base and the 200 steps by 3 points or more, with the paired interval above 0.
  600 games show a true gain of about 7 points four times in five, so 3 to 7 points will probably end "not shown". Then 1,200 more games each on seed 703, once, and all 1,800 decide, with a 98% interval because it is a second look at the same question.
- **It does not count for now.** Salamence v1.1 to v1.3 share one network, so a copy of v1.1 is nearly a copy of an opponent in the final test, and it says nothing about people. Whether carrying it is allowed is Hank's decision. Until then it is ranked apart and nothing is built on it.

### Twin 3: learning from results, with search on (08:39 UTC)
O after 240 rounds against n122, 100 steps each, likeliest move: **46.8% +- 3.3** (600 games, seed 701). Upper end 50.1. **Closed**: at this scale training on results makes the network no better inside the search either, and perhaps worse.

*Corrected 08:41 UTC:* this log said the result-trained twin had seen more games than any of our engines. Wrong: Metagross's log has a farm of 1,142,000 games and Tyranitar v1.10's judge used 600,000. The finding stands, the comparison does not.
*Taken off the list:* `both_nets` (averaging two networks): Metagross's log has tried it twice and found nothing.

### Added to the list, rule first (08:41 UTC): `blind30`
Answering, with 30% of the weight, an opponent that cannot see our sets, over six guesses at theirs. On record 52.6% [49.8, 55.4] (Metagross, 500 pairs, 0.5 s a move). It is the only idea with a positive record between engines that Salamence does not have, so it gets 1,200 games (seed 701, 100 steps).
A lead if it scores 52% or more with the lower end at 50% or above; closed if the upper end is under 52%; else not shown. I expect 51 to 52.5%.

### How quickly being read can be noticed: what will be done with it (08:41 UTC)
`mg_sal` gives a player's "read" values against an ordinary engine, `mg_br` against an exploiter with an exact copy. `lab/reads.py` sets the alarm so that at most 1 in 100 runs of 100 ordinary games raises it, and counts the games until the exploiter is noticed.
- Worth building if it is noticed within 25 games at the median: over 100 games the exploiter then gets about 57.5% for 25 games and 51.4% after, 52.9% in all, and ordinary matches cost nothing.
- Dropped if the median is above 60 games (55.1% or more in all: it fails the bar). Between: only with a cheaper mix from the first game.

### Correction (08:42 UTC): the copy's gain is about half of what I wrote
The proper base has now been played: n122 against Salamence v1.1 on the same games, seats and seed as the predictors (`mg_sal`): **50.5% +- 3.4**, not the 47.3% of the run with the seats reversed.

| Predictor | Score | Against the base on the same 300 pairs |
|---|---|---|
| none (`mg_sal`) | 50.5% +- 3.4 | |
| our own search in the other seat (`ask_own`) | 49.3% +- 3.4 | -1.2 +- 4.5 |
| an exact copy of Salamence (`ask_copy`) | 55.0% +- 3.6 | **+4.5 +- 4.7: not shown** |

So "+7.7" and "6 to 8 points" were wrong, and so was calling the copy a lead: by the rule written before the test, a gain whose interval includes 0 is "not shown". The replay on seed 702 decides.
Our own search as the predictor has an upper end of +3.3: not shown, and no reason to go on beyond `ask_own8`.

`hl_base`, the engine without habits against the network that copies people (drawing its moves): 85.0% +- 2.6. The habit run on the same games is playing.

### Learned habits (08:46 UTC), 600 games each on the same games
| Against | Without | With `habit=0.5` | Paired gain |
|---|---|---|---|
| Salamence v1.1 | 50.5% +- 3.4 | 50.7% +- 3.4 | +0.2 +- 4.6: nothing, no harm |
| the network that copies people, drawing its moves | 85.0% +- 2.6 | 89.5% +- 2.3 | **+4.5 +- 2.9** |

- As expected on both. The gain doesn't grow with games (+8.0, +1.0, +4.5 over the three hundreds of pairs, all noise), so what is learned may be "people in general" and not this one opponent. `hm_pred`, a general model of people, tells them apart.
- **Rule for the replay, written before `hm_habit` and `hm_pred` were read:** seed 702 alone, 600 games each. A lever counts as a lead for the plan only if it gains 3 points or more there with the paired interval above 0.

### The shared model of ladder players as opponent (08:49 UTC), 600 games each on the same games
| | Score | Paired gain |
|---|---|---|
| nothing | 90.8% +- 2.2 | |
| `habit=0.5`, learned from its moves only | 94.0% +- 1.8 | +3.2 +- 2.7 |
| `pred`, a network that copies people, 60% of the weight, half trusted | 93.8% +- 1.9 | +3.0 +- 2.5 |

- Less than the 5 to 8 points I expected; both intervals are clear of zero. A win rate of 91% leaves little room.
- The two gains are the same size, so habits may only relearn "people in general". Salamence v1.3 already leans on a general model of people, so what counts is habits **on top of** one.
- **Test and rule, before it runs:** `hm_both` (that general model, with habits learned as a tilt on it) against `hm_pred` on the same games. New over Salamence v1.3 only if it gains with the interval above 0; I expect 0 to +2, not shown.

### Noticing that we are being read (08:56 UTC): dropped by its rule
`mg_br`: n122 at its likeliest move against the exploiter with an exact copy, 60 pairs: our player scored 50.0% +- 7.4 (on record 42.5% over 2,000 games; the sample is small).
- What the player sees of being read is almost nothing: -0.0226 a turn against -0.0264 in ordinary games, with a spread of 0.10. With 1 false alarm in 100 runs it notices the exploiter **after more than 200 games at the median**; with 5 in 100, after 174. *(Corrected 10:10 UTC: `reads.py` counts pairs, and I had written them down as games: 100 and 87.)*
- The rule was: drop above 60 games. **Dropped**: the exploiter would have taken nearly its whole gain by then. Waiting for losses is slower still (57.5 against 50 needs about 170 games). Limit: 60 pairs of the read player.
- So bar 2 has to be met by how the engine plays from the first game on.

### Mixing only where it matters: `mixp=1`, rule first (08:56 UTC)
On record the turns on which Metagross protects carried 5.6 of the exploiter's 7.4 points. Never tried: always the likeliest move, **except when that move is a Protect; then draw from the strategy**. *(Wrong, corrected 10:10 UTC: Metagross's `pmix=0.15`, drawing only who protects, is nearly the same. Its exploiter fell from 58.1 to 54.7 +- 2.7 on the same 1,000 games.)* In a short trial it drew on about 22% of turns.
- Cost: `mix1_sal` against Salamence v1.1 on the same 300 pairs as `mg_sal` (50.5%).
- Safety: the exploiter with an exact copy that also knows this rule, 300 pairs (seeds 711 to 714) against `mixp=1` and against plain likeliest-move play.
- **Lead** if the exploiter's score falls by 3 points or more on the same pairs and the cost against Salamence is 2 points or less. **Dropped** if the exploiter loses less than 1 point, or the cost is 4 or more. Else not shown.
- 600 games a side give about +-5 on each difference, so this can only be a first look. I expect the exploiter to fall by 2 to 4 points and the cost to be 1 to 2.

The copy replays (`q6`) move behind this: they do not count until Hank decides on copies.

### An exploiter that learns from results alone (08:57 UTC)
X starts as n122 and learns only against a fixed n122 that always plays its likeliest move (bare networks, sets open, 90 rounds of 4,000 games = 360,000 games, 26 minutes on one core).
- Drawing its moves it went from 29.7% to about 49%. At its likeliest: **53.9% +- 0.8** (10,000 games). n122 against itself is 50 by definition, so this is a real gain of about 4 points, the first in Phase 1 from learning by results.
- Reading: aimed at one fixed opponent, learning finds a counter where self-play found nothing (50.1). It is still under the 55% of the bar, on a player with no search, after half an hour. A day would probably find more, so E1b in the final test is a serious exploiter.
- **Next, rule first:** `x_search`, X inside the search against n122 inside the search, 600 games. It asks whether a network taught to beat an older engine still beats it when both search. Lead for "training against a league of our older engines" at 53% or more with the lower end at 50 or above; closed if the upper end is under 53. I expect 49 to 51.

### Hidden sets at the accuracy a returning opponent gives (09:06 UTC)
`sets60`: closed sheets, their real set known for 60% of their Pokemon, the back two not known, against the usual six guesses: **53.7% +- 3.3** (600 games).
- Items right 84%, unseen moves 90%, whole sets 76%, against 60, 73 and 40% for the guesses. Dragonite's log has items at 76% before the first meeting, 90% after one to four, so this is about what one or two earlier meetings give.
- So sets are worth about 4 of the 11 points of full knowledge to someone who has met the team before; the other half is mostly the back two and the last quarter of the sets. For strangers better guessing can't bring items from 60% beyond about 70 to 76%: by this line 1 to 2 points.

### Endgame time (09:15 UTC): the first positive test between two copies of the same engine
`late`: 1,600 search steps once five or fewer Pokemon are left on the field and bench together, 100 steps otherwise, against 100 throughout: **54.0% +- 3.2** (600 games). I expected 51 to 52.
- **It is probably not a gain we can have.** At 2 s a move our engines already make some 2,400 steps (Metagross's log: 1,176 a second), more in endgames, where a step is cheaper. It says that search pays in endgames, which Dragonite's log also found, not that ours is too shallow there.
- **The question that counts, rule first:** `late8`, 12,800 steps in endgames against 1,600 there, all else equal, 600 games (seeds 711 to 714). At the usual rate 1,600 steps take about 1.4 s and 12,800 about 11 s, less in endgames.
  Lead for "exact or longer endgames" at 53% or more with the lower end at 50 or above. Closed if the upper end is under 53. I expect 50 to 51.

### Replay of learned habits on seed 702, first half (09:15 UTC)
Against the network that copies people: 85.3% +- 2.7 without, 91.5% +- 2.1 with, **+6.2 +- 3.3** on the same games. It holds on new seeds (+4.5 +- 2.9 before).

### A better judge of positions (09:25 UTC): the strongest lead so far
`roll32`: one turn ahead on 8 x 8 menus, each outcome judged by 32 quick games drawn from n122's own first guesses, against the same look with n122's own win chance: **58.0% +- 5.2** (200 games; I expected 55 to 60).
- Same moves considered, same depth, same policy. Only the judgement differs, so **the network's judgement is what limits the engine**. It also explains why more time buys nothing: more search with the same judge.
- On record, the same direction: Tyranitar v1.10 taught its judge from 600,000 quick games, cut its typical error at openings from 12.5 to 10.7 points of win chance (Salamence's: 11.9) and beat v1.9 53.1 +- 2.4 in real Showdown. It was not shown better against other engines.
  32 quick games have an error of up to 8.8 points from luck alone. Salamence tried 8 a leaf: 51.0 +- 6.1.
- It would help against every opponent, needs no information about them and does not make us easier to read.
- **Rules, before they run.**
  1. `roll32_731`, `_732`: replay on new seeds, 200 games. With only 200 games, both sets of seeds together must have the lower end above 50, and the new one alone must be above 53.
  2. `rollfull`: the same played-out look against n122's **full search at 1,600 steps** (about 1.4 s a move), 400 games. The played-out look takes 0.4 to 0.7 s, so this is a fair fight at our real thinking time.
     Lower end above 50: playouts can go into an engine as they are. Upper end below 50: only a network taught from playouts can use the lead. Between: not shown. I expect 46 to 50, because a search of 1,600 steps is itself worth about 10 points over one look.

To make room, `late8` and the copy replays move to after the plan.

### Replay of learned habits and the general model of people, seed 702 (09:24 UTC)
Against the model of ladder players, on the same games: habits 96.0% against 92.5%, **+3.5 +- 2.4**; the general model 95.2%, +2.7 +- 2.6. By the rule (3 points and the interval above 0) habits pass on both opponents, the general model does not on this seed alone.

### Planning for an opponent who cannot see our sets (09:28 UTC): a lead by its rule
`blind30`, closed sheets, six guesses: 30% of the opponent we answer plays without knowing our sets and our back two. **54.4% +- 2.5** over 1,200 games (I expected 51 to 52.5; rule: lead at 52 or more with the lower end at 50 or above).
- On record 52.6% [49.8, 55.4] over 1,000 real Showdown games (Metagross, 0.5 s a move). Two independent tests now point the same way, and Salamence has nothing like it.
- It needs no information about the opponent and attacks the fault named in the brief: guessing the hidden sets and then playing as if everyone saw everything.
- **Next, rules first** (300 pairs each):
  - `blind30_702`: replay on new seeds. It holds if the score is 52% or more; both together must have the lower end above 51.
  - `blind60_702`: twice the weight on the same games. Better only if it is ahead by 3 or more; else 0.3 stays.
  - `blindopen_701`, `_702`: open sheets, so only the back two are hidden. Lead if both together score 52% or more with the lower end at 50 or above; closed if the upper end is under 52. I expect 50 to 52: Metagross never tried it there.

### A network taught to beat n122, inside the search (09:28 UTC): closed
`x_search`: X inside the search against n122 inside the search: **47.3% +- 3.5** (600 games; upper end under 53). What it learned against n122's bare moves does not survive the search. With the twins this is the third network trained by results that is worth no more, or less, inside the search (48.7, 46.8, 47.3). A league trained this way is closed at our scale.

### Selective mixing, first half (09:28 UTC)
`mix1_sal`: against Salamence 49.7% +- 3.4, on the same games -0.8 +- 4.4 against always the likeliest move. It drew on 29.5% of the turns. The cost is within the rule; the exploiter's half is running.
Habits on top of the general model, seed 702: +1.0 +- 1.8 (seed 701: +1.2 +- 2.3). Not shown on either.

### Deeper search everywhere (09:39 UTC)
`steps1600`: 1,600 search steps against 100: **61.5% +- 5.9** (200 games; I expected 55 to 58). So the lab's usual 100 steps are far from full strength, and what is measured there has to be shown again at full time.
Beyond that the return fades: on record 2.5 times the time of Salamence 48.8% (588 games, 750 against 300 ms), 5 s against 2 s 45.0 [40.9, 49.1], Salamence 2,000 against 500 ms 50.9 +- 4.2.

### Replay of planning for an opponent who cannot see our sets (09:48 UTC): holds
`blind30_702`, new seeds: **52.8% +- 3.6** (600 games). By the rule it holds (52 or more; both together 53.9 +- 2.1 over 1,800 games, lower end 51.8).
Read it by the replay, because the first run was picked for looking good: about +3 points at 100 steps, not +4.4. The replay alone would not show it. In real Showdown it may be less again.

### Playouts against a full search (09:48 UTC): closed as they are
`rollfull`: one turn ahead with 32 playouts an outcome, against n122's full search at 1,600 steps: 37% +- 5.6 over the first 200 games. The rule was 400 games; I stopped at 200: the other half would have had to score about 56% to lift the upper end to 50.
So playouts cannot simply replace the search. What stays is a judge **taught** from playouts and used inside the search.

### Closing the blind-opponent tests (10:06 UTC)
- `blindopen`, open sheets (only the back two hidden): 47.0% +- 3.3 and 48.0% +- 3.7, together **47.5% +- 2.5** over 1,200 games. **WITHDRAWN at 10:10 UTC, see below: the test pictured an opponent who cannot read our sheet, which is false with open sheets.** (First written: closed, and it even costs.)
- `blind60_702`, twice the weight: 54.5% +- 3.7 against 52.8% on the same games for 30%. Not ahead by 3: 0.3 stays. It does show the gain does not hang on one setting.

### An independent check of the draft plan (10:09 UTC)
Four reviewers who had not seen my conclusions tried to break the draft. Every score, interval and paired gain recomputes from the files. What they broke:
- **The open-sheet test of the first lever was wrong.** The opponent it pictured could not see our items and moves, although with open sheets everyone can. The loss of 2.5 points shows only that a false picture costs. Withdrawn, and repeated properly below.
- **Metagross's 52.6% is not a test of this lever alone:** it switched on its own set guessing at the same time, and against Dragonite the pair of them showed -2.5 [-11.6, +6.6]. "Two independent tests point the same way" was wrong.
- Three earlier levers of this kind (`lean=0.6`, Salamence's ladder model, its models fitted to one engine) gained in the simulator and showed nothing at full time.
- The likeliest gain in Showdown is therefore nearer 1.5 points than 3, and the planned test was sized for 3.
- Several statements about older work were wrong or too strong; `EVIDENCE.md` is corrected.

**Repeated properly, rules first** (300 pairs each, seeds 701 and 702):
- `bopen`: open sheets, and the pictured opponent knows our sets but not which two wait in the back. Lead if both together score 52% or more with the lower end at 50 or above; closed if the upper end is under 52. I expect 50 to 51.
- `bsets`: closed sheets, and the pictured opponent does not know our sets but does know our back two, on the same games as `blind30`. It asks which half carries the gain. The simpler half is built only if it is not behind by more than 1 point.

### The final test proposal, third version (10:12 UTC)
- The copy (E1) now plays half with closed sheets, told our sets. The preview budget is 7.0 s, not 7.5: Salamence went over 8 s with budgets of 9.0 and 8.5. The ladder's noise is now given for the difference of the two engines (9 to 13 points).
- How the untouched teams were counted. Stores read: `teambuilder/meta/events`, `teambuilder/meta/matches`, `tour-field-2`, `ladder/bo3.json`, `tyranitar/data/events.json`. Of the 125 sixes in `final.txt`, one was only met in play and 19 were listed at an event before Dec 23 (20 together); 97 are left if the public replays of Dec 23 are taken out as well.

### Second independent check, and what it changes (10:22 UTC)
Three new reviewers read the rewritten plan. The mistakes that matter most:
- **My match script never gave Metagross its book of known teams** (`MG_BOOK`), so with closed sheets it would have played below its release strength. Found before any game was played with it; fixed in `match/base.sh`.
- The cheapest check of the first lever is not the 16-hour match in Showdown but the same simulator test at the depth we really search. It has not been done at more than 100 steps, and `lean`, a lever of the same kind, lost there (42.8% +- 3.4 at 1,600 steps after a gain at 400).
- Two tests announced at the start were never played (hidden sets at a real guesser's level, preview plan at a real predictor's level), and the test of moves the search never considers looked only at their moves, against a twin.
- Preview budget: 9.0 and 8.5 s were the slowest previews, not the budgets (8.0 s). With the same overrun 7.0 s would still go over 8 s, so the proposal is now 6.8 s.

**New tests, rules first** (n122, 300 pairs, seed 701 unless said):
- `sets30`: closed sheets, 30% of their Pokemon known besides the usual guesses, against the usual six guesses. I expect 52. Lever 6 stays open only if it scores 52% or more.
- `plan25`: own previews, told their four and leads right one time in four, against not told. I expect 52. A lever only at 53% or more.
- `wide_sal`, `wide_hm`: lists of 32 of our and 28 of their moves instead of 16 and 14, same steps, against Salamence v1.1 and against the model of ladder players, on the same games as `mg_sal` and `hm_base`. Their real move is off our list there on 14% and 38% of the turns. A lever if either gains 3 or more with the lower end above 0; I expect 0 to 1.
- `blind1600`: lever 1 at 1,600 steps a move for both sides, closed sheets, 1,200 games on seeds 741 to 748. **Under 50%: lever 1 is dropped** without the match in Showdown. 50% or more: the match decides. A true 1.5 points passes about seven times in eight, a lever worth nothing half the time. I expect 51 to 52.

### Drawing only on Protect turns, second half (10:23 UTC): on the line, not shown
`ex_top` and `ex_mix1`, seeds 711 to 714, open sheets, 600 games each: the exploiter with an exact copy scores 59.2% +- 3.3 against always the likeliest move and **56.2% +- 3.2** against `mixp=1`, on the same games -3.0 +- 3.9. The rule said "a lead if it falls by 3 or more and the cost is 2 or less": met by nothing to spare (-3.0, cost 0.8 +- 4.4), and neither number is shown.
It stays on the list as a lead, but it can't carry bar 2 alone: at a true 56 the exploiter passes no test of 55%. The exploiter was tuned against other ways of drawing, so against this one it may still do better.

### Playouts as a judge, one turn ahead, on new seeds (10:31 UTC): holds by its rule, smaller
`roll32_731`, `_732`: 59.0% +- 7.8 and 50.0% +- 10.1, together **54.5% +- 6.4** (200 games). With the first run (58.0) 56.2% +- 4.1 over 400. The rule (both sets together with the lower end above 50, the new one alone above 53) is met. Read by the new seeds it is +4.5 +- 6.4, which alone would not be shown. It is the ceiling of a better judge one turn ahead, not what a taught network would reach.

### Lever 1 with open sheets, and which half of it carries the gain (10:47 UTC)
- `bopen`, open sheets, the pictured opponent reads our sheet but not our back two: 51.2% +- 3.4 and 50.2% +- 3.4, together **50.7% +- 2.4** over 1,200 games. Not a lead (52 needed), not closed either (upper end 53.1). As I expected: with open sheets there is almost nothing left for them not to know. Lever 1 stays a closed-sheet lever.
- `bsets`, closed sheets, the pictured opponent knows our back two but not our sets: 55.5% +- 3.5 and 52.8% +- 3.5, together 54.2% +- 2.5; on the same 1,200 games -0.3 +- 3.3 against hiding both. So the gain comes from the hidden sets. By the rule (not behind by more than 1 point) **the simpler half is what gets built**.
- `blind1600` therefore tests that half (`bback=1`). Changed before the run started, the rule stays: 1,200 games, under 50% drops lever 1.

### Longer lists of moves (10:47 UTC): closed
32 of our and 28 of their choices instead of 16 and 14, the same 100 steps. `wide_sal` 49.0% +- 3.2, on the same games -1.5 +- 4.5. `wide_hm` 87.2% +- 2.5, **-3.7 +- 2.7**: worse, although their real choice was now off the list on 18.5% of the turns instead of 37.8%. The search spreads itself thinner than the extra moves are worth. On record it was the same at 1,600 steps and at full time.

### The two tests I had skipped (10:51 UTC)
- `sets30`: 30% of their Pokemon known, so items right 72% of the time instead of 60% and whole sets 58% instead of 39%: **54.2% +- 3.3** (I expected 52). By the rule lever 6 stays open. With 60% known it was 53.7% +- 3.3, so the first step up in accuracy is worth as much as the second. But 72% is about what our engines manage already at a first meeting (70 to 76% on Dragonite's record). What is left for them is the way from there to 84%, on which nothing more was gained here (-0.5 between the two tests). First step if this lever comes up: measure how often v1.3 itself is right on teams it has never seen.
- `plan25`: told their four and leads by a predictor right one time in four: **46.2% +- 3.6**. Closed by the rule (53 needed); trusting such a predictor costs. Limit: against a twin our own guess is already right 67% of the time, so the test says little about strangers, where it is right about 5% of the time.

### The manager approves the plan, not the final test (11:07 UTC)
Approved under the owner's delegation, once the setup check passes: `blind1600`, then the base match, then levers 1, 2 (with its kill test) and 3, with the keep-or-drop rules as written. The final test waits for the owner, and **nothing is built before he accepts it**. Agreed changes:
- On against off is played with Salamence v1.2's settings on both sides, so that no frozen version is used; with v1.3's settings I only check that nothing breaks.
- A drop at `blind1600` or at lever 2's kill test counts as a failed lever. Two in a row: stop and write down the ceiling.
- The version of lever 1 is chosen: the picture of an opponent who doesn't know our sets but knows our back two (`blind=0.3:bback=1`). It is not switched again after `blind1600`.
- If `blind1600` drops lever 1, lever 2's kill test follows the base match at once.
- Copies of older engines stay out unless the owner says otherwise.

### Showdown setup check (11:19 UTC): passed
Salamence v1.2 against Dragonite v1.8, closed sheets, 60 pairs, seed `proof-1`: 67-53, **55.8% [48.1, 63.6]**. The interval holds the 60.2% on record, and there was no fallback, illegal move, timeout or crash. Slowest move 2,212 ms, slowest preview 8,279 ms (budget 8,000), 27.6 s a game with two at a time.
`blind1600` started right after it.

### Salamence v1.4 replaces v1.3 (11:23 UTC)
Released on Dec 26 at 11:01 UTC, commit `a2f16218e` (checked on `main`, in `ladder/versions.json` and in its handover). Level with v1.3 on the same 1,200 games: 744 wins against 747. By my rule it is now the Salamence of the base match, the possible base and the final opponent.
- Built from that commit into its own folder; `habit.json`, `ladder.bin` and `salamence.bin` have the sums of its handover.
- Settings in `match/base.sh`: its `SAL_SET` with `habit=ladder:wont=0.5:pgames=6:pmost=0.9`, memory `mw=0.9/8@0.8:own:op:bk`, starting empty and lasting 50 pairs. With open sheets I add the 0.35 that Versus uses there (`mw=0.9/8/0.35@0.8`); v1.4 itself names no open-sheet setting.
- Lever 1's on-against-off match is played with v1.3's settings on both sides, v1.3 being an older version now.
- A v1.5 that appears after the base match has started changes nothing in it.

### Do both engines read their settings? (11:28 UTC): yes
Three smoke runs of the match script (2 pairs each: v1.4 against Metagross with closed and with open sheets, Metagross with lever 1 on against off): no trouble. Then both settings broken on purpose: with a wrong `habit=` file v1.4 crashes at once, and with a wrong `MG_BOOK` Metagross says that it goes on with the usage lists alone. With the real script neither happens, so v1.4 has its model of ladder picks and Metagross its book. (Without `MG_BOOK` at all it would have said nothing: that was my bug.)

### Lever 2's kill test, prepared, rules first (11:44 UTC)
A judge taught by results, as Tyranitar v1.10 did it, but for n122 and inside Metagross's search.
- **Data** (`pg rolls`): 600,000 quick games between 9,349 public teams (none of their sixes is a development team), three positions a game (the opening and two later ones), each played out 8 times by n122's own first guesses. One core makes about 1,500 playouts a second beside the running test.
- **Teaching** (`train_judge.py`): a copy of n122 learns the share won. Two versions: results alone (`J0`), and half results, half n122's own opinion (`J0.5`). Only its value is used; the moves come from n122 (`val=`).
- **How far off the judge is today**, on 4,000 positions of development teams played out 32 times: 11.7 +- 0.5 points on openings, 10.6 +- 0.8 later. A trial with 2% of the data brought 11.4 and 10.4, so the trainer works. Tyranitar went from 12.5 to 10.7 and from 10.7 to 9.6.
- **Choice of the version**: 600 games each against n122 at 100 steps, open sheets with the back two hidden, seed 751. The better one goes on. This choice shows nothing by itself.
- **Kill test**: that one against n122, both at 1,600 steps, open sheets with the back two hidden, 1,200 games, new seeds 761 to 768. **It goes on only if the lower end is above 50%** (about 52.7). Otherwise lever 2 has failed. I expect 51 to 53: one chance in four.
- It runs after the base match, whatever `blind1600` says, unless the manager puts something else first.

### Lever 1 at full search depth (12:27 UTC): DROPPED
`blind1600`, 1,600 steps a move on both sides, closed sheets, 1,200 games on seeds 741 to 748: **49.3% +- 2.4**. The rule was: under 50% drops it. I had expected 51 to 52.
- At 100 steps the same change had 54.2% +- 2.5 (and 52.8% +- 3.6 on new seeds). So the gain belonged to a shallow search. That is the second lever of this kind that loses its gain with depth, after Metagross's `lean`.
- The interval reaches to 51.7, so a gain of 1.5 points isn't ruled out. The rule was written to stop here all the same, and 16 hours of Showdown for a half chance of showing 1.5 points would be badly spent.
- By hundred and fifty games: 43.3, 45.3, 52.0, 45.3, 50.7, 52.0, 51.3, 54.7: nothing strange in that spread.
- It counts as **the first failed lever**. Next is lever 2's kill test, after the base match. If that fails too, I stop and write down the ceiling.
- **There is no first ladder build.** Nothing I have would play differently from Salamence v1.4 and be better.
- Metagross v0.2 plays closed sheets with this lever on. This test gives no reason to think that it helps it.
The base match (Salamence v1.4 against Metagross v0.2, seed base-1, closed sheets first) started at 12:27 UTC.

### What the 100-step results are worth now, and lever 2's choice moved to full depth (12:32 UTC)
Agreed with the manager, before any game of lever 2:
- **J0 or J0.5 is picked at 1,600 steps**, not at 100: 600 games each against n122, open sheets with the back two hidden, seeds 751 to 754. The kill test stays as written, on new seeds 761 to 768.
- **A gain at 100 steps is no lead until it is repeated at 1,600.** Lever 1 went from 54.2 to 49.3.
- **Levers closed at 100 steps were closed for shallow search only.** One by one:

| Closed at 100 steps | At full depth | Would I judge it differently? |
|---|---|---|
| Longer lists of moves | on record 48.3 against 49.5 at 1,600 steps, -3.2 [-9.3, +2.8] at full time | no |
| Networks taught by results (twins, X) | the two twins also gained nothing without any search, X +3.9 without | no: a deeper search leans less on the moves the network likes first |
| Drawing on Protect turns | not tested | open: a deeper search repeats itself more or less, so both the exploiter's score and the cost can move |
| A predictor's word on their next move, half trusted | not tested | open, but the real predictors are worse than the one that failed |
| Their preview plan, told right one time in four | the test is about preview, not depth | no |
| Learned habits, against engines and people | not tested | no opinion: +0.2 and +1.1 were not shown to begin with |
| A copy of the opponent's engine (+4.5 +- 4.7) | not tested | open; the owner decides whether copies count at all |
| Better set guesses (+4.2 +- 3.3, stays open) | knowing all items, moves and abilities was worth about 18 points to Metagross in Showdown (62.3 against 44.6), and 8.1 [0.9, 15.4] to Salamence | a little better than before: what sets are worth does not vanish with depth. How much of it a better guess can get does not follow from that |
- The Showdown match on record that tested better set guesses and lever 1 together (52.6 [49.8, 55.4]) now speaks for the set guesses alone, if for anything.

### Base match, closed half: Salamence v1.4 53.0% [49.3, 56.7] against Metagross v0.2 (14:43 UTC)
318 to 282 over 300 pairs, real Showdown at full time, seed base-1, `SHEETS=cts SEED=base-1 MINUTES=112 bash match/base.sh W s14 m02 300 OUT` (stopped by its clock after 247 pairs, then went on with the same command). Raw files: `results/phase1/base_cts/`.
- No illegal move, fallback, timeout or crash on either side. Slowest move 2,218 ms (Salamence) and 2,242 ms (Metagross); slowest preview 8,222 and 8,113 ms.
- After 247 pairs the score stood at 54.3 [50.2, 58.3]. I saw that because the script prints it when it stops; nothing was decided on it, and the last 53 pairs brought it down to 53.0, where the interval holds 50 again.
- The base is decided over both halves together, as written before the match. The open half (300 pairs, same seed) started at 14:43 UTC.

### Which engine lever 2's kill test is played in: the base (14:48 UTC, before any of its games)
The manager's question: the test as prepared teaches n122 and plays in Metagross's search, but the base looks like being Salamence v1.4. A pass would show nothing there, and a fail would end the project on a test in an engine I'm not building from. That is right, and it was a gap in my plan.
1. **Can the lab teach and play Salamence v1.4's own network and search? Yes.** The lab's copy has v1.4's network (`salamence.bin`, same checksum) and the same simulator. Its search differs from v1.4's in two things that change no game: a list of moves the app wants to see, and arithmetic for browsers. What v1.4 adds is all at preview and in memory, and this test plays both sides with the same drawn fours, without previews.
   - New code: `lab/src/sal.rs` (`sw:NET:...`, Salamence's search over the same guessed worlds as in the other tests, with `val=NET`) and `lab/src/bin/srolls.rs` (the data, with Salamence's own network playing the games out). It is written but not built: building would take time from the running match.
   - Both sides play with the settings Salamence plays with: `people=ladder:ph=0.6:pe=0:ps=0:cap=0.5`, likeliest move.
2. **If Salamence is the base, data, teaching, choice and kill test are all done with Salamence's network, instead of n122's.** Same number of quick games (600,000, three positions each, 8 playouts), same two versions (results alone, and half results with half the network's own opinion), 600 games each for the choice on seeds 751 to 754, 1,200 games for the kill test on seeds 761 to 768, open sheets with the back two hidden, six worlds. **Same rule: it goes on only if the lower end is above 50%.**
   - Depth: as many search steps for both sides as v1.4 reaches in **one second a move**, measured once before the first game. On record 2 s is not shown to beat 0.5 s for Salamence (50.9 +- 4.2), so one second is full depth. 1,600 steps were Metagross's number.
   - Extra cost: about a quarter of an hour of checks and up to an hour of games. Under the two hours allowed.
   - Checks before the first game: the taught network's win chance is the same in training and in play; `val=` with Salamence's own network gives exactly the same games as no `val=`; how far off Salamence's judge is on positions of the development teams, before and after.
3. **What the result will mean.** A pass shows a gain in the simulator, for the base, against itself. It earns the build and then the match in Showdown, nothing more. A fail counts as lever 2's failure for Salamence: the second in a row, and I stop.
4. If Metagross takes the base after all, the test stays as written before, in Metagross.
My odds that it passes: one in five. Salamence's network was already taught partly by results in its own self-play, so there may be less to gain than Tyranitar found.
- Also from the manager: any candidate's first Showdown match uses the 6.8 s preview budget, so that what is measured is what would ship. (Salamence's preview went over 8,000 ms in 434 of the 600 games.)

### Six fresh readers on lever 2's scripts: faults found before any data was made (14:55 UTC)
Three read the data maker, the trainer and the test; three more tried to refute what they found. They ran nothing. What held up:

| Found | What it would have done | Now |
|---|---|---|
| The data left out every position in which a fainted Pokemon is being replaced or a pivot chosen. The search asks the judge about those all the time: in our simulator a turn stops there. (Tyranitar's doesn't, so its recipe didn't need them.) | pushed the test towards failing, by an unknown amount | every position on the way can be drawn, and the errors are given apart for replacements |
| The test dealt both sides random fours, so the judge was never used at preview. Salamence's own log: 1 s of preview search was worth 57.2 +- 3.8 against none, "the preview is worth more than the play". | hid part of a real gain | both sides pick their own fours, with their own judge, 1 s of preview searches |
| 1,200 games miss a true gain of 2 points 63 times in 100, and a miss ends the project. (The mark is 52.4, not 52.7 as I wrote.) | hid real gains | 1,800 games, see below |
| Nothing said what happens if the teaching itself fails | the test would then judge the trainer, not the idea | a mark for the teaching, below |
| The trainer taught a row for "no move" that the engine leaves out | next to nothing | fixed for n122; Salamence's trainer never had it |
| With open sheets, a Pokemon wrongly guessed in the back got a guessed set, not the one on its sheet | noise, alike for both sides. `bopen` and `blindopen` had it too | fixed |
| A learning rate never tried: the trial ended inside its warm-up | possibly too little learning | two rates tried on a quarter of the data |
| Half-taught networks under the final name, results of other games taken over silently, a failed data run not noticed, no pooled score | mistakes by hand | each refuses now |

**The rules, changed before any data or game of lever 2, for the manager's yes or no:**
1. **Data**: 500,000 quick games, three later positions from each and the opening of every second one, 8 playouts each: about 1.75 million positions, as many as before.
2. **Has the judge learned?** Measured on about 4,500 positions of development teams played out 32 times. At least one of the two versions must bring the error over all of them down by **0.7 points** (half of what Tyranitar got: 1.8 on openings, 1.1 later). If neither does, I may repair the teaching once, which is no failed lever. If the repaired one misses too, lever 2 has failed.
3. **Choice**: `J0` against `J0.5` directly, 600 games, seeds 751 to 754, instead of each against the old network. It answers the same question better with half the games. A draw goes to `J0`.
4. **Kill test**: 1,800 games instead of 1,200, on seeds 761 to 772, one look at the end. Same rule: **on only if the lower end is above 50%** (a score of about 52.0). A true 51 passes 17 times in 100, 52 half the time, 53 85 times, and no gain at all 2 or 3 times.
5. Both with own previews (1 s of searches) and one second's worth of search steps a move, on both sides.
- Together 2,400 games as before, at about 22 s each: some 3.7 hours, and an hour for data and teaching.
- What a fail then closes: a judge taught by results, for moves and preview together.
Commands: `lab/judge_sal.sh` (data, rate, both judges), then `lab/work.sh`, then `score.py --pool`. If Metagross takes the base after all, the same rules hold there, with `pg rolls` and `mg:`.

### Lever 2's rules, agreed with the manager (14:56 UTC; no data and no game yet)
Moving the test into the base, own previews, 1,800 games with one look, `J0` against `J0.5` directly and the mark for the teaching: all approved, with these limits.
- **One look** means `score.py --pool 900` over all pairs. The scores of single seeds that `work.sh` prints don't count, and neither stop nor lengthen the run.
- The match between `J0` and `J0.5` says nothing about either against the old network.
- **The mark** is read once, for the finished `J0` and `J0.5`, on positions of its own (`srolls` seed 22), not on those the learning rate is chosen by (seed 21). It is given as the drop of the error against the old network on the same positions, with its interval; the point estimate decides. A repaired teaching gets a third set (seed 23).
- **A repair** only after a missed mark, never after a game's score was seen: the cause written down first, at most 3 hours, the same 0.7. A second miss is lever 2's failure.
- **Depth**: not the same steps for both sides, as I had it, but each side's own number, measured at 1 s a move with the machine as loaded as in the test. A second network costs time in a real game, and the test counts what exists. I expect the two numbers to be nearly alike, because Salamence's search already looks at a position again when it grows there; only the second store of sets is extra.
- **Correction:** I wrote that one second is full depth for Salamence. That isn't shown: 50.9 +- 4.2 comes from 340 games of an early version, and 2 s may be worth up to 5 points over 0.5 s. One second is what the hours allow. **A pass must then hold in real Showdown at 2 s and with the 6.8 s preview** before anything is kept.
- The same limits hold if Metagross takes the base.
Data, teaching, choice and kill test now run one after the other as soon as the base match is done.

### Base match done: Salamence v1.4 51.9% [49.3, 54.6] over 1,200 games; it stays the base (17:06 UTC)
| Half | Salamence v1.4 - Metagross v0.2 | Score | Slowest move | Slowest preview | Salamence's previews over 8,000 ms |
|---|---|---|---|---|---|
| Closed sheets, 300 pairs | 318 - 282 | 53.0 [49.3, 56.7] | 2,218 / 2,242 ms | 8,222 / 8,113 ms | 434 of 600 |
| Open sheets, 300 pairs | 305 - 295 | 50.8 [47.1, 54.6] | 2,024 / 1,989 ms | 8,455 / 8,309 ms | 12 of 600 |
| **Both, 600 pairs** | **623 - 577** | **51.9 [49.3, 54.6]** | | | |

- Expected: Salamence slightly ahead or level. **It is not shown to be the stronger one.** The rule, written before the match, was that Metagross takes the base only if it is ahead over all 1,200 games with the lower end above 50%. It isn't ahead, so **the base is Salamence v1.4**.
- Commands: `SHEETS=cts SEED=base-1 MINUTES=112 bash match/base.sh W s14 m02 300 OUT`, and the same with `SHEETS=ots`. Raw files: `results/phase1/base_cts/`, `results/phase1/base_ots/`. Totals counted again from the raw games.
- No illegal move, fallback, timeout or crash in any of the 1,200 games.
- The machine restarted at 15:54 UTC in the middle of the open half. 152 whole pairs and Salamence's memory files were on disk; the same command went on from there. The two games being played then were played anew; no pair is half old, half new.
- Previews: up to 8,455 ms, above the 8 seconds of bar 6. The candidate needs the 6.8 s budget, as agreed.

### Lever 2 in Salamence: built, checks passed, data started (17:09 UTC)
1. **The win chance in training is the one in play**: off by 0.17 points on average with every Pokemon standing (at most 0.6), 0.09 with some gone (at most 1.3), 0.09 on replacements (140 positions). That is the size of the 16-bit rounding in play (0.31, 0.11 and 0.14 when the trainer rounds too).
2. **`val=` with Salamence's own network plays exactly the same games as no `val=`**: every score and every length alike, in 6 pairs with drawn fours at 300 steps (seed 901) and in 30 pairs with own previews at 100 steps and no preview clock (seeds 902 and 903, once on one side and once on both).
3. How far off Salamence's judge is, before and after: comes with the test positions, below.
Command: `T=(public teams) bash lab/judge_sal.sh W BIN`: data (seed 12), rate, `J0`, `J0.5`, then the mark on seed 22.

- One position of the 4,550 is off by 5.8 points in check 1 on the full test set (none other by more than 1.8). A Pokemon there has about 1 HP, which the record rounds to none. Salamence's own training records round the same way. Left as it is (17:13 UTC).
- The games are run by `lab/judge_play.sh`: `steps` (measured on seeds 741 to 744, 40 pairs, whole turns only, scores not looked at), `choice`, `kill`.

### Lever 2: the taught judge is better, the mark is met (18:04 UTC)
Data: 500,000 quick games of Salamence's own network, 1,749,855 positions, 27 minutes. Rate 1e-3 (error 9.33 against 9.52 for 2e-4 after two passes over a quarter of the data). Four passes over all of it, 6 minutes for each judge.

**The mark, read once**, on 9,099 positions of development teams nothing was chosen by (seed 22), each played out 32 times. Typical error of the win chance in points, the playouts' own luck taken out:

| Judge | Openings | Later turns | Replacements | All | Smaller than Salamence's own by |
|---|---|---|---|---|---|
| Salamence's own | 12.19 +- 0.70 | 9.69 +- 0.43 | 11.08 +- 0.68 | 10.45 +- 0.33 | |
| `J0` (results alone) | 10.32 +- 0.68 | 8.07 +- 0.38 | 9.30 +- 0.60 | 8.75 +- 0.29 | **1.70 [1.46, 1.94]** |
| `J0.5` (half its own opinion) | 10.80 +- 0.67 | 8.47 +- 0.40 | 9.71 +- 0.61 | 9.17 +- 0.30 | 1.29 [1.15, 1.42] |

- Expected: about what Tyranitar got (1.8 on openings, 1.1 later). Happened: about that, and a little more on later turns. The mark was 0.7: **met by both, no repair needed.** It says that the judge is nearer to how quick games end, not that it wins games.
- The engine reads both files as the trainer does (off by 0.1 to 0.2 points, at most 1.2; 200 games, seed 98).
- Files: `results/phase1/judge_sal/`. Checksums of the judges in `judge.out`.

### Lever 2's depth: a clock instead of a number of steps (changed at 18:04 UTC, before any score was looked at)
Agreed was: measure how many steps each side makes in one second a move, and give each side its own number. I measured it as agreed (seeds 741 to 744, 40 pairs, four games at once): 14,273 steps alone and 13,716 with a second network. **These averages stand for no real turn.** Turn by turn (seeds 745 to 748, 16 pairs, 667 turns):

| Pokemon standing | Turns (alone) | Typical steps in 1 s, alone | With a second network |
|---|---|---|---|
| all 8 | 101 | 1,352 | 1,328 |
| 6 or 7 | 99 | 1,824 | 1,824 |
| 4 or 5 | 70 | 5,024 | 4,496 |
| 2 or 3 | 64 | 36,928 | 34,640 |

Near the end the search keeps running into finished games, and such steps cost next to nothing. A tenth of the turns makes 70% of all steps. With 14,000 steps for every turn the first turns would take about ten seconds, and no other single number would be right for both ends either.
- **So both sides play by the clock: one second for every move.** That is what was meant: each side gets the depth it can pay for, and what the second network costs (about 2% on the first turns, 5 to 10% later) is counted by itself. It is also how they play in Showdown. The price: the games can't be repeated move for move.
- Both sides of a game run in one process on one core, one after the other, so a slow moment hits both alike. Nothing else runs meanwhile. What each side reached is written down with the results.
- The scores of the 56 pairs played for these measurements were not looked at and count for nothing.
- Everything else stays: seeds, numbers of games, one look, own previews with 1 s of searches, lower end above 50%. The choice starts now. Its two sides cost the same, so the change favours neither. Its score stays closed until the manager has said yes to the clock.

### The manager's answer on the clock (18:06 UTC): yes, for the choice and the kill test
The choice games already running count, and its score may be opened when all 600 are done. Conditions for the kill test: nothing else runs on the machine; after a restart only unfinished pairs are played again; what each side reached in steps and ms a turn is written down with the result, by Pokemon standing (`lab/turns.py`), and if the taught side's clock ran more than 2% longer on average, that is said beside the score; one look, all 900 pairs. The kill test starts without another question unless the choice shows something odd.

### Lever 2, choice: `J0.5` goes into the kill test (19:00 UTC)
`J0` against `J0.5`: **49.2% +- 3.6 [45.6, 52.7]**, 295 to 305 over 600 games (seeds 751 to 754, one second a move, 18:04 to 19:00 UTC, no fault). Command: `bash lab/judge_play.sh choice W cl`; files in `results/phase1/judge_sal/choice/`.
- The two are not shown to differ. The rule was: the better one goes on, a draw goes to `J0`. I never wrote down what a draw is. I read it as an equal score, the plain sense, so **`J0.5` goes on with 305 wins**. To call this a draw now would be to change the rule after seeing the score. The mark had `J0` ahead (1.70 against 1.29 points), so nobody knows which is better in play.
- This says nothing about either against Salamence as it is. The kill test has seeds of its own, so the choice can't colour it.
- Both reached the same depth, 1.00 s a turn. The table by Pokemon standing comes with the kill test: this run was started before the script wrote it down.
**Kill test starts now:** `bash lab/judge_play.sh kill W cl J0.5`, 1,800 games, seeds 761 to 772, one look over all 900 pairs, lower end above 50% or lever 2 has failed. My odds: one in five, as before.

### Before any score of the kill test exists (19:02 UTC)
The manager counted the choice again from the raw pairs (49.17 +- 3.57) and reads "a draw" the same way: `J0.5` stays in. **If `J0.5` fails, lever 2 has failed.** `J0` gets no kill test of its own as a second try, since that would be the better of two looks. `CEILING.md` may name it as not tested in play against Salamence.

### Lever 2 has FAILED its kill test: 51.1% +- 2.0 [49.0, 53.1] (21:52 UTC)
`J0.5` (Salamence with a judge taught half by results) against Salamence as it is: **919 to 881 over 1,800 games**, 900 pairs, seeds 761 to 772, one second a move, own previews, open sheets with the back two hidden. The rule was: on only if the lower end is above 50%. It is 49.0. **Dropped.** One look, over all 900 pairs at once; no score was seen before.
- Command: `bash lab/judge_play.sh kill W cl J0.5` (19:00 to 21:52 UTC). Files: `results/phase1/judge_sal/kill/` (score of every pair, what each side reached on every turn).
- Expected: one chance in five to pass. Happened: a small lead that luck alone could have made. **Not shown** is not "no effect": the true gain lies anywhere between -1 and +3. A true +1 fits best, and this test shows a true +1 only 17 times in 100. The rule doesn't ask what it might be.
- Both sides had the same time and depth: 1,003.2 ms a turn with the second network, 1,003.3 without. Typical steps with the new judge / without: 1,368 / 1,376 with all 8 standing, 1,888 / 1,900 with 6 or 7, 4,816 / 4,872 with 4 or 5, 39,508 / 39,696 with 2 or 3. One turn of 16,342 took 2.2 s, on the side without. No crash, nothing played twice.
- What was learned: the judge got clearly better at saying how quick games end (error 10.45 down to 9.17 points for this version), and the best estimate of what that is worth in games is one point, with anything from -1 to +3 possible. Tyranitar's log had +3.1 +- 2.4 for the same idea, which this doesn't contradict. My reading, not shown: at full depth the search corrects much of what a worse judge gets wrong, as with lever 1, which also shrank with depth.
- `J0` was never tested in play against Salamence and gets no second try, as written before.

**This is the second failed lever in a row. As the brief says, I stop building and testing here and write what I think the ceiling is: `CEILING.md`.**

### A correction found while writing the ceiling: what Salamence v1.4 gained in Versus (21:55 UTC)
Versus finished its matches of v1.4 against Dragonite v1.9 and Tyranitar v1.10 today (merged 20:41 UTC). Paired with v1.2's matches over the same 225 team pairings (`lab/versus_gain.py`):

| Sheets | Against | v1.2 | v1.4 | Gain | First half of the rounds | Second half | The opponent's own win chance on turn 1 |
|---|---|---|---|---|---|---|---|
| closed | Dragonite v1.9 | 56.1 | 62.8 | +6.7 +- 2.8 | +7.2 +- 3.8 | +6.1 +- 3.8 | -1.9 +- 0.6 |
| closed | Tyranitar v1.10 | 55.2 | 60.0 | +4.8 +- 2.8 | +7.4 +- 3.6 | +2.1 +- 4.1 | -2.1 +- 0.8 |
| open | Dragonite v1.9 | 56.5 | 59.5 | +3.0 +- 2.7 | +3.4 +- 3.9 | +2.4 +- 4.0 | -0.4 +- 0.6 |
| open | Tyranitar v1.10 | 56.1 | 54.9 | -1.2 +- 2.8 | -2.0 +- 3.8 | -0.2 +- 4.3 | -0.4 +- 0.5 |

- Closed sheets, both together: **+5.7 +- 2.0**. Open: +0.9 +- 1.9, not shown. For other teams than these 15 the ranges are wider (Versus gives +2.0 to +13.7 and -0.1 to +8.6 for the two closed gains).
- My plan and evidence said "v1.4 isn't shown to be stronger than v1.2" (+2.1 +- 3.6 against older engines). For closed sheets that is out of date; both files say so now.
- Read only, from games other projects had played. Nothing was tuned.

### A lead closed by calculation, no games: a better preview board (written 22:05 UTC)
Before choosing lever 3 I worked out what a perfect board of team-preview choices could be worth to Salamence. `lab/src/bin/pvmat.rs` writes the network's whole 90 by 90 board of preview choices for a pairing; `lab/preview_room.py` adds the noise that 24, 100 or 170 quick searches leave, solves the board, and compares it with solving the true one (40 pairings of development teams, 2 draws each).
- A perfect board is worth +2.3 ± 0.7 points over no searches, +1.5 ± 0.7 over 24 (one second), +0.6 ± 0.7 over 100, **+0.0 ± 0.5 over 170 (about 6.8 s, what we will use)**.
- A check that only partly holds: the recorded gain of one second of searches over none was +7.2 ± 3.8 (an older network), and this method finds less than one point of it. So the method may understate everything. Against that, 4 s against 0.3 s of preview showed 51.7 ± 4.0 in games.
- Reading: worth a point at most. Not lever 3.

### Lever 3 chosen, as far as its first check: one network taught by several (written 22:13 UTC, before any number of the check)
The owner wants the work to go on, and the manager asked for the choice by expected gain for the hours.

**Bad news first, about my own report.** The first `CEILING.md` gave this idea one chance in five and didn't say that averaging has failed three times on record *within* a family: Salamence's two networks 48.2 ± 4.2, its r6 to r9 no better on held-out games ("the networks share their mistakes"), Metagross's three 52.7 ± 3.4 for three times the cost. I had even taken it off my list on Dec 26 for that reason. What has never been tried is averaging *across* families: Salamence's and Metagross's networks have different inputs and learned from different games. The report now says this, and the odds are down to 1 in 10.

| | Idea | Expected | Why here |
|---|---|---|---|
| **Lever 3** | Several teachers, one pupil of today's size | +0.5 points, 3 at the most; both halves of bar 1 | The first check needs no match and settles more than this idea (below) |
| Next | Better guesses of hidden sets | +1, closed sheets only | Our engines already know 70 to 76% of a stranger's items, where most of the gain was seen; 60% of sets told was no better than 30% |
| Next | A faster search | +1 to +2 if it were four times faster; both halves | Salamence had 50.9 ± 4.2 at 2 s against 0.5 s. A step is about 36 simulated turns in 740 µs, so four times isn't in reach by tidying up |
| Not again | More self-play | unknown | The Salamence project is doing it (+2.4 ± 1.2 at 48 steps); its networks can become teachers when they are public |

**Why this check first.** Lever 2 made the judge much better at saying how *quick* games end, and that gave +1.1 ± 2.0. Two explanations fit. (a) Quick games are the wrong truth: against games between players who search, it judges no better. (b) The judge no longer decides much at one second a move. Under (b) every idea about a better judge is dead, this one too. The check tells them apart, and measures how wrong today's judge is at all.

**The check, no matches** (`lab/src/bin/truth.rs`): 3,000 positions from games between searching players on the development teams, one a game, seed 23, three in eight of them openings. From each, eight games to the end, four with Salamence's search on both sides and four with Metagross's, 100 steps a move. Six judges are compared with how those games end: Salamence's r8, `J0`, `J0.5`, Metagross's n122, and two averages in log odds with equal weights: r8 with n122, and r8 with n122 and `J0`. The measure is the squared error with the dice of the eight games taken out.
- **Go on to the pupil** only if one of the two averages has at least a quarter less squared error than r8, the 97.5% interval of the difference clear of zero, **and** at least twice the gain `J0.5` shows here (that much was worth about one point). Otherwise lever 3 is closed without a match.
- If r8's own error is under 4 points, better judges are closed as a whole at our thinking time.
- I expect the average to be 10 to 15% better, so more likely than not this closes it (2 in 3).
- Then, if it passes: the pupil is taught, and its match against Salamence v1.4 gets a rule of its own, sent to the manager before the first game.

### A tool: the luck of the dice taken out of a score (written 22:13 UTC)
With `LUCK=NET`, `cl` compares on every turn what a network says of the position that came with its mean over 64 other throws of the same turn, and adds up the difference. Given the two choices it is zero on average whatever the network thinks, so taking it off the score is honest. On 378 games of Salamence against itself at 200 steps (seed 890, stopped early for time, no lever in it): interval ± 4.18 as played, ± 3.62 without luck, **worth 1.3 times the games** (`lab/luck.py`). Most of what makes a game's result noisy is not the dice of the turns. It will be printed beside the raw score; the raw score decides unless a rule says otherwise beforehand.

### A second check without matches: what one second a move gives away (written 22:26 UTC, before any number of it)
Salamence's own log says a one-second search gives away 0.29 ± 0.15 points of win chance a turn against a ten-second one, with **one** known position. In play the second is split over six guesses at the hidden Pokemon, so each guess gets a sixth of the search. Nobody has measured that.
- **How:** turns kept from games of Salamence against itself (`GAP=` of `cl`), half with open sheets and the back two hidden, half closed with 30% of the sets known (as good as our real guesses). Two searches of 30 s judge each other's choice and the one-second search's (`lab/src/bin/gap.rs`, `gap.py`), so that a long search's own luck is in neither. Same network everywhere: this measures the search, not the judge.
- **What it decides:** a game has about eight such turns. At **0.3 points a turn or less** in both halves a better search can't be worth more than 2 points a game, and the idea is closed. At **0.5 or more** in either half it becomes a candidate for lever 3, should the teachers fail. Between: only if a change already written gets back half of it.
- **The change to try** (`cheap=K`, in the lab's copy of the search): a cell of the game is worth the mean of a few grown samples of the turn's dice. Growing one costs about 36 looks of the network, looking at one more throw costs a single one. So: many throws looked at once, plus what growing changed on the few that were grown. Same answer in the long run, less noise in a second. With `cheap=0` the search plays move for move as before (6 pairs of games identical).
- I expect 0.3 to 0.5 points a turn, and `cheap` to get back a quarter.

### Lever 3's check: three conditions added at the manager's word, before any number was looked at (written 22:33 UTC)
The run goes on untouched; so far I have only counted its lines. The manager keeps the rule (a quarter less squared error than r8 with the 97.5% interval clear of zero, and at least twice what `J0.5` gains) and adds:
1. **Metagross's search plays half of the games that make the truth, and a network may be right about its own engine's games.** So every error is also given against Salamence's games alone and Metagross's alone (`lab/truth.py`; the raw file has always kept them apart). To go on, the *same* average must also have less error than r8 on Salamence's games alone, 95% interval clear of zero, because the pupil will play in Salamence's search.
2. **"r8's error is under 4 points" closes better judges only if the upper end of its 95% interval is under 4.**
3. The raw score decides matches; the score without luck is printed beside it.

Averaging has failed **four** times on record, not three: Dragonite's two networks scored 48.8 ± 4.9 (`engine/docs/ENGINE.md` line 1669). Report and sources are corrected.
If the check passes I still owe, before any match: an honest comparison with Salamence's own wider network `a128` as the teacher, and what becomes of lever 3 if v1.5 passes its test and is the new base. If it doesn't pass, lever 3 as an idea is closed without a match and the next one is taken.

### The second check (one second a move): sharper before it starts (written 22:34 UTC, no number seen)
With 99 positions of open sheets the interval would be about ± 0.3 points a turn, too wide for a rule at 0.3 and 0.5. Changed before the start: about 300 positions with open sheets and 207 with closed ones; long searches of 15 s instead of 30 (at most 100,000 steps, for memory). Searches tested, all on the same positions: 1 s as it is, 1 s with `cheap=8` and `cheap=3`, 0.25 s and 4 s as they are. Seeds: positions 871 to 873, searches 31. The rule stays, judged on the point estimates; the first `cheap` that looks good is only a lead and has to repeat on new positions.

### Four readers went over both checks and the record, before any number was looked at (written 22:44 UTC)
Two tried to break the measuring tools, two searched every engine's log for the next idea. None opened the running file. Nothing voids either check. What changes, all of it before the numbers:

**First check (teachers), stricter.** The gain on all games is exactly the mean of the gains on Salamence's games and on Metagross's, so n122's home advantage can lift an average over the quarter by itself. So for the same average the quarter, and twice `J0.5`'s gain, must also be reached **on Salamence's games alone** (point estimates; the manager's 95% interval clear of zero stays). Also said now:
- What the positions are: half of the games start from random fours, and half of the later positions come from games with one choice in ten at random. Only about 1,125 of the 3,000 are from plain searched play. `J0` and `J0.5` learned from positions made in a similar way, so their gain may look larger here than in play.
- r8 made all the positions; n122 is asked from one side only, as its own engine does.
- An upper end above 4 points for r8's error does *not* show that a better judge is worth having: with this many positions the upper end is above 4 even if the truth is 3.

**Second check (one second a move), corrected.** The tool gives the loss against another *long search*, so it is a lower bound, and I had planned to use it as an upper one. New rule:
- What decides is the paired difference between 1 s and 4 s. No tidier search can beat four times the time by much. **Closed** if the upper end of that difference is under 0.25 points a turn in both halves (2 points a game with closed sheets, about 1 with open ones, where only half of the turns have more than one guess). **A candidate** if the difference itself is 0.25 or more in either half. Between: open, and only a change already written that shows a gain of its own keeps it alive.
- Three long searches of 10 s, not two of 15, one of them with `cheap=8`, so that they can judge each other. Tested: 1 s, 4 s, 0.25 s, 1 s with `cheap=8`, 1 s with `base=4:cheap=8` (four throws shared by all choices of a guess before the tree grows).
- An interval that holds zero won't count as proof that `cheap` does nothing: about 500 positions can't see a quarter back.
- It says nothing about a search of another *shape*: all of them share menus, depth and network.

**Against `cheap`, found in the record:** Tyranitar tried what reads like the same idea at 2 s a move: 48.2 ± 4.0 and 51.0 ± 4.0 (`tyranitar/docs/PLAYER.md` line 371). Metagross measured that above 1,000 steps a search gives away almost nothing more than the difference between two 10,000-step searches. I now expect the second check to close the idea.

**The scouts' other finds**, for the choice after this: v1.4 leans on its model of ladder players against engines too, up to half of the weight, and nobody has measured at full depth whether that helps or hurts there; `a128` as a network for the team preview alone; the opponent's choices as evidence about their sets (closed sheets only, tried once by Metagross with no gain). None is expected to be worth more than about a point.

### A finer test for changes of decisions, tried out (written 23:16 UTC; a trial of the tool at 150 steps, no lever in it)
A match of 1,800 games sees 3 points four times in five. For ideas worth 1 point I built a test that plays no match: Salamence plays itself, and on every decision of both seats its own search chooses several times and the changed search chooses as often, with the same knowledge and time. Every choice is judged by the mean win chance after the turn against each choice the other seat made (`SHADOW=` of `cl`, `lab/shadow.py`), by three networks: r8, `J0` and Metagross's n122.

| Trial, 54 pairs, 4 choices each | Differs from its own spec | Points a game (r8 / J0 / n122) | Should be |
|---|---|---|---|
| the same search again | 50% of decisions | -1.5 ± 1.4 / -0.8 ± 1.4 / -1.0 ± 1.4 | 0 |
| draws from its mix (`floor=0.15`) | 54% | -2.1 ± 1.4 / -2.5 ± 1.5 / -2.3 ± 1.6 | below 0, as in matches |
| 20 steps instead of 150 | 54% | +0.2 ± 1.7 / -1.2 ± 1.5 / -1.9 ± 1.7 | well below 0 |
| no model of ladder players | 56% | -1.6 ± 1.8 / -0.3 ± 1.8 / -0.9 ± 1.7 | open |

- **It can't see depth.** Twenty steps against 150 is several points in matches and hardly shows here: the judge looks once, just after the turn. So it is only for changes in what we expect of the opponent or in how we choose, not for faster or deeper search or a better judge.
- The control is off by two of its standard errors with one judge of three. It is zero by construction, so I take that for chance, and will run the control again beside every use.
- For the same machine time its interval is about 2.5 times narrower than a match's.
- **Learned on the way: the same search, run twice on the same position, plays a different move in half of all decisions.** Among equal engines much of the game is a guessing game, and which of the near-equal moves is right depends on what the other side happened to choose. That is one more reason why better judging and deeper looking move the score so little.

### Lever 3's check: FAILED its rule, closed without a match (23:47 UTC; written 23:49 UTC)
3,000 positions, 24,000 searched games, one run without interruption (22:13 to 23:47), 3,000 whole lines and records, no unfinished game. Command: `python3 lab/truth.py results/phase1/truth/t23.txt 4 r8 J0 J0.5 n122`; output beside it.

| Judge | Typical error, all games | Squared error against r8 (97.5%) | The same on Salamence's games alone (95%) |
|---|---|---|---|
| r8 (today's) | **14.8 points** [14.0, 15.6] | | |
| `J0` | 14.2 | -8% [-14, -2] | -7% [-13, -1] |
| `J0.5` | 14.0 | -11% [-14, -8] | -9% [-12, -6] |
| n122 (Metagross) | 14.1 | -10% [-18, -1] | -11% [-18, -3] |
| r8 with n122 | 13.6 | **-16%** [-20, -11] | -14% [-19, -11] |
| r8, n122 and `J0` | 13.4 | **-18%** [-22, -14] | -16% [-20, -13] |

- **Correction of Dec 30: the "r8" of this check is Salamence v1.4's network (`718ef566`), not our `r8` (`dcc70495`), which is what `g3` plays with and which didn't exist yet. The number was never `g3`'s.**
- The rule wanted 25% and twice `J0.5`'s gain (22%). Neither average reaches either, on all games or on Salamence's alone. **Teaching one network by several is closed.** No match was played, so by the manager's word it isn't a third failed lever.
- Averaging across families does help the judge (clear of zero everywhere), more than any one network. Measured by what `J0.5` was worth (11% less error, +1.1 ± 2.0 points in games) it could give one or two points at best.
- Expected: 10 to 15% better, 2 in 3 to close. It was 16 to 18% and closed.

**What I did not expect: every judge we have is about 14 points wrong about how strong games end.** The question behind the check was whether better judges are dead. They are not: the limit was 4 points, and r8 is at 14.8.
- It isn't one engine's style. The part of r8's error that Salamence's games and Metagross's games share, free of dice, is **14.0 points** [13.1, 15.0]; n122's is 13.3. The two players' own truths are only 9.4 apart.
- It isn't boldness: sharpening or flattening r8's numbers changes nothing, and they are right on average (it says 25%, they win 24%; 75%, 75%).
- **Openings are worst.** How strong games end differs by 25.1 points from one opening to the next; r8's numbers only by 18.2. So it misses about half of what decides a game once the leads are on the field.
- Lever 2 taught the judge how *quick* games end. That took its error there from 8.5 to 6.8 points, but here only from 14.8 to 14.0. So explanation (a) holds at least in part: quick games were mostly the wrong truth.
- Caution: this error may hold things no judge can learn at a useful price, for instance which of several near-equal moves both engines happen to like. And a one-second search already repairs part of it by looking ahead; how much isn't known. That is measured next.

### Two more checks without matches, rules first (written 23:51 UTC; neither has started)
**A. How much of the judge's 14.8 points a search repairs** (`bin/truth.rs` with REPS 0). The same 3,000 positions of seed 23, each searched with 100 steps and for one second, everything seen; the search's own win chance against how the 24,000 games ended. No decision hangs on it alone. I expect a one-second search to remove a third of the squared error, less on openings. If it removes two thirds or more, the judge matters little at our thinking time after all, and I say so.

**B. What a team preview that knew how strong games end would be worth** (`bin/leads.rs`). My calculation of 22:05 UTC ("a better preview board is worth a point at most") took r8's own searched numbers as the truth. With r8 missing half of what separates openings, that has to be asked again.
- 100 random pairings of the development teams, seed 24. Each side prepares as in play (1 s). Twelve of our plans, namely the one it would bring and the eleven others r8 likes best, are each played 24 times to the end against the same draws from the other side's mix, 12 by Salamence's search and 12 by Metagross's, 100 steps.
- *What decides:* the plan is picked by one engine's games and scored by the other's, both ways round, against the plan we bring today. Neither dice nor one engine's style can then fake a gain. Twelve games a plan pick badly, so this understates what is there. Beside it: the spread of the plans' true worth inside a pairing, from what the two engines' games have in common, and what the best of twelve would be worth with that spread.
- **A candidate for the next lever** if picking by the other engine's games gains 2 points or more with the 95% interval clear of zero, or if perfect knowledge would gain 5 or more with the lower end above 3. **Closed** if perfect knowledge has its upper end under 3. Between: not shown, and it goes behind other ideas.
- It is an upper limit for a lever, in two ways: the other side's mix is known here, and a network will learn only part of the truth. If it passes, the next step is again no match: teach a judge for openings on how searched games end, and see how much of the 14.8 it removes on the openings of seed 23.
- I expect a true spread of 3 to 5 points and 5 to 8 for perfect knowledge, so more likely a candidate than not. The likeliest reason it comes to nothing later: a network can't learn it from the games one machine can play.

**C. Did r8 learn from the wrong kind of games?** (queued after A and B; written 23:52 UTC, before any number) Reading Salamence's self-play code: its games *draw* every move from the search's mix, with 4 in 100 at random. Every engine we meet plays the *likeliest* move, and so did both players of the truth check. If that is why r8 is 14.8 points off, it is right about the games it learned from.
- The first 1,500 positions of seed 23 again, eight games each by the same two searches at 100 steps, but drawing from the mix (`floor=0`). r8's typical error there, against its error on the same positions in the likeliest-move games.
- If r8's squared error is lower by a third or more with drawn moves (95% interval of the difference clear of zero), the cure is cheap and new: teach the judge from searched games in which both sides play the likeliest move. If not, the error comes from somewhere else (too small a network, too few games) and the cure is more of the same, which the Salamence project already does.
- I expect a drop, but less than a third.

### Corrections and what the manager asked for (written 00:02 UTC)
**Correction 1.** "It misses about half of what decides a game once the leads are on the field" was too strong. Free of dice, r8 explains **64%** of the variance between openings (true spread 24.3 points, r8's 18.2, slope 1.07) and misses **36%**. Over all positions it explains 84%.

**Correction 2.** "That took its error there from 8.5 to 6.8 points" (lever 2, quick games) rests on a guess of mine for the noise of the dice, not on a measurement. Only the held-out loss is measured.

**The main doubt, for whoever reads 14.8 as room to grow.** It is a distance from perfect knowledge, not a gain in reach. r8 itself was already taught by games between searching players. Everything known to help takes a similar small slice:

| What | Off the held-out loss | On whose positions |
|---|---|---|
| Salamence's 300,000 new games (`a64`) | 0.0045 to 0.005 | theirs |
| the same games, twice the width and three deep (`a128`) | 0.007 to 0.010 | theirs |
| `J0.5` | 0.0054 ± 0.0016 | ours |
| r8 with n122 | 0.0081 ± 0.0021 | ours |
| r8, n122 and `J0` | 0.0093 ± 0.0021 | ours |

The two sets of positions differ, so the comparison is rough.

**The running one-second check:** "a candidate" there is a point estimate, so it earns a repeat on new positions, not a match. And four seconds is a ceiling, since nothing makes the engine four times faster. While it ran, between 23:51 and 00:01, I compiled and tried the tools below at the lowest priority for about four minutes; positions searched in those minutes lost at most a few per cent of their time.

### Scoring Salamence's new networks: what I expect and what it would mean (written 00:02 UTC, before any number)
Salamence put `a64`, `b64` and `a128` on its branch **for measuring only** (its session wants to be asked before any goes into another engine). One question: does more searched self-play, or a wider network, move the 14.8? It is no lever and reopens no rule of lever 3.
- **How.** The same 3,000 positions of seed 23, against the same 24,000 games, paired with r8, by turn 1 / turns 2 to 4 / later (`lab/values.py`).
- **Expected**, from the losses above at about 2% of squared error for each 0.001: `a64` -9%, `b64` -12%, `a128` -16%.
- **If `b64` and `a128` stay within about 20% of r8's squared error**, more games and more width don't reach most of the error, and "teach a judge on strong games" needs a new reason before it costs machine time.
- **If one of them takes off 25% or more**, judging is open again, and the way there is Salamence's: more games, wider network. One chance in ten, I'd say. Between the two: not decided.
- **Teams.** None of the 100 development sixes the positions come from is in any team file on Salamence's branch that I could read (ladder, tournament, built, generated, Tyranitar's 1,921, our 22). I can't see the list of 1,621 ladder opponents that made up a quarter of round 10's teams, nor r8's own pool as it was; I'll ask.

**How much of the error is only our truth.** The truth was played at 100 steps, about a thirteenth of a second's thinking. So the first 900 positions get four more games each at 400 steps, two by each engine. What counts is the error that *both* truths see. I expect 80 to 90% of r8's squared error to be confirmed. If it is under 60%, the 14.8 is mostly about how weak searches play, and I withdraw it as a guide.

The search's own error (100 steps, one second; check A above) is reported against the same truths, paired with r8's.

### The preview check, second version of its rule (written 00:02 UTC; replaces B above; it waits for the manager)
B asked only what perfect knowledge would be worth. Now it first asks about something we could play tomorrow. New program `lab/src/bin/leads.rs`, reading by `lab/leads.py`.
- **Four ways to choose our plan** (four Pokémon, two leads), each in 6.8 s on one core all told, with Salamence v1.4's settings for the preview, everything seen:
  - 0: today's, r8.
  - 1: **the candidate.** r8, n122 and `J0` averaged look at all 8,100 starts instead of r8 alone, which costs about a second of the 6.8. The rest of the time goes to r8's searches as today, and their corrections are added to the average. Battles stay with r8. `J0` is in it because this very average had the smallest error on openings in the finished check (-21%), not for its score in games.
  - 2: what Salamence v1.5 will do: the whole preview by `a128` (their `pvnet`, +1.5 ± 1.5 in their simulator at 48 steps).
  - 3: way 2 with `a128`, n122 and `J0` averaged.
- **Games.** 400 random pairings of the development teams, seed 25, never used before. The other side prepares as way 0 does. Every plan some way likes best is played 24 times to the end against the same draws from the other side's mix, 12 by Salamence's search on both sides and 12 by Metagross's, at 100 steps. Where two ways choose the same plan, their difference is 0. No plan is chosen by the games that score it.
- **Rule for what we could ship: way 1 against way 0 over all 400 pairings.**
  - **Candidate** if it gains 1.0 point or more, with the 95% interval clear of zero and more than nothing in each engine's games.
  - **Dropped** if the upper end is under 1.0.
  - Between: not shown, and it goes behind other ideas.
  - A candidate still has to pass a match in Showdown, whose rule goes to the manager first.
- **If v1.5 brings its own network for the preview:** way 3 against way 2 says what our average would add to that. If the point estimate is zero or less, a passing way 1 isn't pursued on its own, because v1.5 would already have it.
- **Check of the tool:** way 2 against way 0 should come out near Salamence's +1.5 ± 1.5.
- **Kept apart, not something we can ship: perfect knowledge.** In every fourth pairing (100) twelve plans are played: the ways' own, then those r8, the average and `a128` like best. From what the two engines' games have in common comes the plans' true spread, and with it what the best plan would gain on today's. As before: teaching a judge for openings is worth a closer look if that is 5 points or more with the lower end above 3, or if picking by one engine's games gains 2 or more in the other's, clear of zero. It is closed if the upper end is under 3.
- **What it can't show:** all sheets are open and the games are quick, so this is a lead and not a decision. The interval of way 1 against way 0 should be about ±1.0 point.
- **I expect** way 1 to gain 0.5 to 1 point and most likely end as "not shown"; one in four to pass. Way 2: +1. Perfect knowledge: 5 to 7.

**Order after the one-second check:** A with the new networks (25 minutes), the 900 positions at 400 steps (50), this check (about 3½ hours) once the manager has the rule, then C.

### Additions to the rules, before any of these tests has started (written 00:06 UTC)
The manager agreed to the preview check with three additions and corrected the rule of C. Order now: one-second check, new networks and searches, the 900 positions at 400 steps, **C, then the preview check**.

**Stop first.** If the 400-step games confirm under 60% of r8's squared error, neither C nor the preview check starts, because both lean on the 100-step truth, and I write to the manager.

**C (drawn moves): its rule had a hole.** When both sides draw their moves, play is looser and results lie nearer to even, so r8's error in points can fall just because there is less to get wrong. So `lab/drawn.py` also gives the share of the truth's variance that r8 leaves unexplained, dice taken out, on the same 1,500 positions. **"The wrong kind of games" holds only if the squared error and that share both fall by a third or more, each with the interval of the difference clear of zero.** Error down but share not: the cause is elsewhere. (In the likeliest-move games the share is 17.6% over all positions and 38% on turn 1.)

**Preview check.**
1. *Interval.* 400 pairings of 100 sixes bring each six back about eight times. `lab/leads.py` now also gives the interval when our teams are redrawn, when theirs are, and with both; the widest decides.
2. *What a pass means.* No match in Showdown can see one point (about 17,000 games). So a pass of way 1 **is not a candidate for a match**. It earns one repeat on new pairings, with stronger play in the games if it can be afforded and at least part of it with closed sheets. If that holds too, way 1 is put aside as a confirmed small gain, to be bundled with others, and a match's rule is then for the bundle. Bar 1 needs about 4 points, so this is a quarter of it at most.
3. *v1.4's settings.* "Salamence v1.4's settings" was wrong: in play v1.4 leans at preview by half on its model of what ladder opponents pick (`habit=ladder:wont=0.5`), from the first game on, and my program didn't. It does now, on both sides and in ways 0 to 3 (`habit.rs` and its data copied from v1.4). What is still not as in play: no memory of earlier games (there are none here), and no hidden sets.

**One way more, my own addition: way 4, today's preview without the ladder model.** v1.4 expects ladder habits from engines too, and its own project reckoned that a perfect answer to that costs 5.6 to 8.0 points. Whether it costs anything against engines was never measured. Way 4 is way 0 with the lean at zero and costs one more preview and few games.
- Its rule stands by itself, the same as for way 1: 1.0 point or more over way 0, widest interval clear of zero, above nothing in both engines' games: one repeat. Upper end under 1.0: dropped as a gain. If way 0 is *better* by that much, the model helps even against an engine and the question is closed.
- A pass would mean "less lean against opponents who play like engines", which needs a way to tell them apart, not a change for everybody: against ladder players the model was worth +1.4 to +2.5 points by Salamence's own estimate.
- The other side here is v1.4 itself, which leans on the same model. It says nothing about Metagross's or Dragonite's previews.
- I expect +0.5, one in five to pass.

With two rules that can pass, one of them passing by luck alone has a chance of about 1 in 20, since each also needs a full point.

**Teams, answered by Salamence's session:** none of the 100 development sixes is in the pool of r1 to r9 and c128 (9,552 teams), in the 1,621 ladder teams or in our own 22. But 59 of the 100 share five or more species with some six of the big pool. It will tell me the 41 others, and r8 against `b64` gets a separate line on those.

### Six fresh readers tried to break the queued tests before they ran; what I changed (written 00:26 UTC, no result seen)
Three agents looked for faults (program, arithmetic, design), three others tried to refute what those found. The hooks, sides, index order and v1.4's ladder lean were read as right. These faults were real and are repaired:

| Fault | What it would have done | Now |
|---|---|---|
| The 400-step games took the same dice as the first 100-step games | made the 100-step truth look better confirmed than it is, by perhaps 4 to 8 points: too easy a stop rule | their own dice (`SALT`) |
| Both engines' games met the same 12 drawn plans | "perfect knowledge" 0.3 to 0.4 points too high | each engine's games have their own draws |
| The perfect-knowledge part can hardly ever say "closed" | with *nothing* to gain it says so in 6 to 11 runs of 100, and it takes 40% of the games | **taken out**; its games go to the ways |
| C averaged Salamence's and Metagross's drawn games | a halving of r8's error in its own kind of games would have read as -29%, a "no" | judged on Salamence's games alone |
| C's "no" would not have cleared "the wrong kind of games" | r8 learned from quick games (30% of moves at 24 steps, 70% at 6, 4% random), not from 100-step ones | a second column plays about like that |
| The other side was always v1.4 | about a third of a gain may only be r8's own mistakes repaired | half of the games are against Metagross |
| v1.5 will probably have its own preview network, yet way 3 against way 2 had only a sign test | way 1 could have gone on with no evidence on the new base | full rule, see below |
| "The question is closed" for way 4 | one opponent, v1.4, can't close it for engines in general | wording changed |

**C, final rule.** All 3,000 positions of seed 23, four games each a column by Salamence's search against itself: (1) moves drawn from the mix, 100 steps; (2) moves chosen about as in the self-play r8 learned from (`own:` in `bin/truth.rs`; left out: a fifth of those games had one side on a bare policy). Each against Salamence's likeliest-move games of the finished check. A column passes if r8's squared error *and* its unexplained share are both lower by a third or more, each difference clear of zero.
- *(1) passes:* playing the likeliest move is what r8 never saw. Teach the judge from games of likeliest moves.
- *Only (2) passes:* its games were too quick and too random. That would be the new reason that "teach a judge on strong games" needs.
- *Neither:* r8 is about as far off for its own kind of games. Then it isn't the kind of games but how much a network of this size learns from this many, and known ways are the only ones.
- I expect -15% for (1) and -30% for (2): neither passes, narrowly.

**Preview check, final rule** (600 pairings, seed 25, no twelve-plan part). Each plan is played 12 times against v1.4 (its preview, its search) and 12 times against Metagross (v0.2's own preview at 6.8 s, drawn as it does in play, and its search). Our side is always Salamence's search. So both halves are games we could really meet, apart from open sheets and 100 steps.
- Way 1 or way 4 against way 0, and way 3 against way 2, each by the same rule: **pass** at 1.0 point or more, the widest interval clear of zero, above nothing against each of the two opponents. **Dropped** if the upper end is under 1.0. Otherwise not shown.
- **If v1.5 brings its own preview network, way 3 against way 2 decides about averaging**, and way 1 against way 0 is only described.
- A pass earns the repeat described above, on new pairings, then with v1.5's real preview network. If way 0 beats way 4, the ladder model helps against these two; other engines stay open.
- *Proof that the hooks work:* `leads.py` prints, free of dice, how much better the average (and `a128`) likes the plans of its own way than r8 does. If that isn't clearly above zero, the result isn't read.
- *Chances, by simulation:* the interval will be about ±0.9 to ±1.1. A true gain of 1 point passes about half of the time at best; a true zero passes about 2 in 100 and is dropped about half of the time. **So "not shown" won't mean "no gain".**
- v1.4 would always bring its likeliest plan; here it draws from its mix. By calculation that moves the differences by 0.1 to 0.3 points, in no agreed direction.
- With closed sheets the average would have to look at up to four guessed worlds, not one. That price shows only in the repeat.
- Time: nearer 6 hours than 3½. It resumes by pairing and is read only when all 600 are done.

**The manager agreed (00:29 UTC) with two conditions, both in the queue now.** (1) If either column of C passes, the preview check doesn't start and I write first: a pass there points at the whole judging error. If neither passes, it starts by itself. (2) C's games have their own dice, not those of the finished check, and every redraw of a position takes its likeliest-move games along. Also agreed beforehand: if the preview check ends as "not shown", the idea goes to the back of the queue, and there is no second long run unless v1.5's own preview network gives a new reason.

### What one second of thinking gives away: CLOSED (finished 01:11 UTC, written 01:14 UTC)
527 positions as Salamence v1.4's player saw them in play (320 open sheets, 207 closed), each searched eight times, the machine to itself apart from the four minutes logged above. Nothing unfinished. `python3 lab/gap.py --ref 3 1s,4s,0.25s,cheap8,base4cheap8 results/phase1/gap/open.txt results/phase1/gap/open2.txt`, and the same with `closed.txt`; output in `gap/result.txt`.

| Win chance given away a turn, in points, against 10-second searches | Open sheets | Closed sheets |
|---|---|---|
| 1 second (today) | 0.08 ± 0.08 | 0.03 ± 0.07 |
| 4 seconds | 0.00 ± 0.07 | 0.01 ± 0.06 |
| **1 s more than 4 s** (this decides) | **0.09 ± 0.08** | **0.02 ± 0.07** |
| 0.25 s more than 1 s | 0.33 ± 0.16 | 0.33 ± 0.19 |
| 1 s with cheap throws of the dice, more than 1 s | -0.04 ± 0.08 | -0.01 ± 0.05 |
| 1 s with four shared throws and cheap ones, more than 1 s | -0.01 ± 0.09 | +0.06 ± 0.08 |

- **By the rule: closed.** The upper ends are 0.17 and 0.09, both under 0.25. Four times the thinking time would be worth about 0.35 points a game with open sheets (only the half of the turns with more than one guess is in here; turns with one weren't measured this time) and 0.2 with closed ones, and nothing makes the engine four times faster. The tidier dice (`cheap`) give nothing that can be seen, as expected.
- **The clock isn't what holds v1.4 back.** Below a second it is: at a quarter of a second it gives away 1.3 points a game more with open sheets and 2.6 with closed ones. So a wider network may cost some time, but not most of it.
- It speaks only of this search with this network: all eight share menus, depth and judge, so what they all get wrong doesn't show. That is what the truth check measures.
- Expected at first (22:26 UTC): 0.3 to 0.5 points a turn, with `cheap` getting a quarter back; after reading the record (22:44 UTC): closed. The first was three times too high or more, and `cheap` gave nothing.

**The lab's preview is v1.4's own.** Without searches, for six pairings, both seats, with and without the ladder model, the lab's copy and v1.4 built from its release print the same 24 mixes to the last digit (`bin/port.rs`). All positions of a trial with new dice are those of the finished check. The queue started at 01:14 UTC.

**One more limit of the one-second check, from the manager (01:16 UTC), who reran the numbers from the raw files and got the same.** A choice is judged against what a long search would play for the other side. Near that balance all the moves in the mix are worth about the same, so the loss is small almost by construction. The check says how little a *perfect* opponent can punish one second of thinking. It does not say how much more a longer search would win from a *weaker* one. The one match on record that varied the time, 2 s against 0.5 s, gave 50.9 ± 4.2: no contradiction, but too wide to confirm anything. No match was played here, so this isn't a failed lever.

### The new networks and the search against how strong games end (finished 01:36 UTC, written 01:37 UTC)
3,000 positions, whole, all with r8's value of the finished check. `python3 lab/values.py results/phase1/truth/t23.txt results/phase1/truth/v23.txt /dev/null results/phase1/truth/who.txt`; full output in `truth/v23.out`. Typical error in points, and squared error against r8's (95%):

| | All | Turn 1 | Turns 2 to 4 | Turn 5 and later | Expected |
|---|---|---|---|---|---|
| r8 | 14.8 [14.0, 15.6] | 15.7 | 13.9 | 14.4 | |
| `a64` | 14.1, **-9%** [-12, -6] | -10% | -7% | -9% | -9% |
| `b64` | 13.8, **-13%** [-17, -9] | -16% | -11% | -11% | -12% |
| `a128` | 13.1, **-22%** [-27, -17] | -21% | -21% | -24% | -16% |
| r8, n122, `J0` averaged | 13.4, -18% [-22, -15] | -21% | -14% | -17% | |
| r8's search, 100 steps | 10.7, **-48%** [-53, -42] | -46% | -45% | -52% | none written |
| r8's search, one second | 10.1, **-53%** [-59, -48] | -56% | -47% | -54% | -33% |

**The networks.** By the rule: *not decided*. `b64` stays well within 20%; `a128` is at 22%, between the two limits (20% known ways don't reach it, 25% judging is open again). It is the best single judge we have measured, 10% [5, 15] better than `b64`, and no worse than three networks averaged (-5% [-10, +1] in its favour). Width did more than twice the games did. An average of `a128` with n122 and `J0` comes to -25% [-30, -21], but the rule asked about single networks, so that settles nothing.

**Teams.** On the 483 positions where both teams are far from everything the networks learned from (at most four species shared): `a64` -4% [-13, +5], `b64` -7% [-18, +6], `a128` -19% [-32, -6]. On the 1,043 where neither is: -8%, -15%, -19%. The gain of `b64` may be smaller on strange teams, but the intervals overlap widely. `a128`'s holds.

**The search repairs half of the judge's error, more than I expected** (a third, and less on openings; there it was most), and less than the two thirds at which I would have said that the judge hardly matters. 100 steps already repair nearly all of that; thirteen times as many add another 10% [3, 18]. What is left at one second is 10 points. Caution: the truth is itself played by 100-step searches, which may flatter searches. The 400-step games, running now, show how much.

### What is left of a better judge after a one-second search? (written 01:37 UTC, before it runs; put in after C)
Networks are measured standing still, but the bot plays them inside a search, which repairs half of the error by itself. If it repairs the same half that a better network repairs, better judging is worth little at our thinking time, whoever teaches it.
- The same 3,000 positions, searched for one second with r8 again (new dice, to see the search's own noise), `b64` and `a128`; `a128`'s double price a look is in it. The search's win chance against the same truth, paired. About 50 minutes.
- **If `a128`'s search has 11% less squared error than r8's or more** (half of its 22%), better judging survives the search and is worth pursuing. **Under 7% (a third) or with zero inside the interval:** most of it is eaten, and I would argue against any lever that only makes a better judge. Between: not decided.
- It is a measurement, no lever, and nothing of Salamence's goes into another engine. The error of a win chance isn't the quality of moves, so it can rule a road out better than in.
- I expect -10% for `a128` and -6% for `b64`: not decided, or eaten.

**The preview check waits for the real thing (01:38 UTC, before it starts).** Salamence's session expects `c64` and `c128`, its last two networks before v1.5 is frozen, between 04:00 and 04:30 UTC. If `c128` is on its branch by 05:15, ways 2 and 3 use it instead of `a128`, since that is what v1.5 would bring to its preview; otherwise the check starts with `a128`. Rules unchanged. Both networks are also scored on the 3,000 positions, for measuring only.

### Before that number: what I would do if a better judge survives the search (written 01:40 UTC; the manager asked)
**The manager reran the network scores** and adds its own measure, the error that both players' games share: `a64` -10% [-13, -7], `b64` -15% [-19, -11], `a128` -25% [-30, -19], r8's one-second search -59% [-66, -52]. By the rule, which used the other measure, it stays *not decided*.

**What would Garchomp add that v1.5 won't have? Honestly, almost nothing.** Wider networks and more games are Salamence's road, and it is on it.
- *The same width at a lower price a look:* saves time only, and tonight's check says that four times the time is worth about 0.35 points a game above one second. No.
- *A network of `a64`'s size taught by `a128`:* the same, time bought with accuracy. No.
- *An average of `a128` with n122 and `J0`:* -4% [-8, +1] on top of `a128`. No.
- *A far wider network* (256, four times the price): the same check says the price would hardly matter at two seconds a move, and going from 64 to 128 wide did more than doubling the games. That is the one open step. But Salamence has the games, the program and the practice for it; here it would take about half a day for perhaps half a point. So I would hand it the evidence, not build it.
- *Other games to learn from:* only if a column of C passes. That would be ours to do.

**So, fixed now:** if a better judge survives and C doesn't pass, "judging is worth pursuing" means "wait for v1.5 and tell Salamence that width is cheap at full time". No judge lever for Garchomp; the hours go to the preview check and then to reading the opponent. If it doesn't survive, the same hours go to the same places, and I tell Salamence so.

**How it is read** (`lab/survive.py`, tried on made-up files): r8's side is the mean of its two runs' squared errors. The rule reads all games. Beside it: Metagross's games alone, since r8's search may be favoured where r8's search also played the games; Salamence's alone; what both share; the 400-step games on the first 900 positions; the three parts of the game.

## Reading the opponent: the paper before any test (Dec 27, 02:08 UTC)
Asked for by the manager as the next direction if the preview check ends "not shown". Four readers went through every engine's records, the recorded games (21,880 ladder games, 34 Versus matches) and published work; one agent then argued for the idea and one against. I recounted the numbers marked *. **Nothing here has been tested, and no test starts before the manager agrees.**

**In one paragraph.** Opponents repeat themselves a lot, and our engines already use nearly all of it. Reading better cannot bring bar 1: it needs about 4 points over Salamence v1.4 and Metagross v0.2, and the best honest reading of an engine at full time gave -0.2 ± 3.4. The one bar it can serve is bar 3, which compares the bot with its own twin without memory. It is worth building for that, as an add-on, not as the way to a stronger bot.

### 1. What the record says, and what is really open
| | What it gave | Source |
|---|---|---|
| Salamence with networks fitted to each engine, 2 s | 736 wins against 738 of the same 1,200: **-0.2 ± 3.4** | Salamence's log, line 142 |
| Tyranitar fitted to Salamence's moves | right 36% instead of 32%; +0.02 ± 0.38 points a turn, own estimate | tyranitar/docs/PLAYER.md:326 |
| Dragonite told who the opponent is | predicts better; -0.07 ± 0.26 points a move, own estimate | ENGINE.md:1521-1552 |
| Habits on top of a general model of ladder players (lab) | +1.2 ± 2.3 and +1.0 ± 1.8 | EVIDENCE.md, section 2 |
| Habits against players who don't search and repeat themselves (simulator, 60 ms) | 82.8 → 92.3 and 58.5 → 78.2; against an engine that searches 60.5 → 61.3 | Metagross's log, line 35 |
| Memory of six returning teams, Metagross, half a second a move | +7.7 [2.7, 12.6] and +10.2 [5.5, 14.9] | its memory/README.md |
| **The same at full time** | **+1.1 [-4.4, +6.7]**: not shown | same file, commit ecbd267bf |
| Tyranitar's memory against six returning teams | +14.8 ± 5.6, nearly all from knowing their sets; leads and results on top -0.8 ± 5.1 | PLAYER.md:204-209 |
| Seven old Versus matches where only one side remembers | that side gains +2.4 ± 1.7 from the early to the late rounds | readers' count |
| An exact copy asked six times (simulator, 100 steps) | 57.5 ± 1.9 against the engine it copies, 47.5 ± 3.1 against another | metagross/exploit/RESULTS.md; its log, line 227 |

**How much they repeat.** Same two teams again: our engines bring the same four 60 to 82% of the time and the same leads 51 to 82%; ladder regulars 65 ± 8% and 63 ± 8% (chance: 7%). Seven other ways of weighing earlier games foresaw ladder leads no better than today's. When a regular meets a *different* team of ours, memory names the leads only 25 ± 3% of the time, and in the final test that is the usual case.

**Playing the likeliest move doesn't make an engine easy to foresee.** Two games of the same engine from the same first position (2 s, open sheets) show the same whole first action 63 ± 8 and 56 ± 7% of the time for Salamence v1.4, 53 ± 8% for Tyranitar v1.10, 41 to 45% for Dragonite v1.9. Its search's own noise is the limit, even for a copy.

**Two corrections to my own record.** (a) I had quoted Metagross's memory gain without saying that it isn't shown at full time. (b)* "A prediction right 41% of the time gained nothing" is true, but the way it was used costs 8.7 points before any signal arrives (41.3 ± 3.3 with an empty signal; the signal then won +7.7 ± 4 back). "Pays only when right half the time" is therefore not shown. A better use might pay earlier. That is open in principle, but see 2.

**Really open:**
1. **Sets of three: who won the last game.*** In nine Versus matches where both sides remember, the side that lost a game does 5.9 points better in the next than the side that won (shuffled results: 0.1, standard deviation 1.2). Our engines lead the same again after 88 to 93% of wins; the memory's formula, rebuilt, expects about one in three. One regular supplies half of our best-of-three ladder sets and leads the same after 92% of wins and 5% of losses; our bots show no gain from that (-1.4 ± 6.1). It was found by looking through about 40 cuts of the data, all on the same 15 teams.
2. **Habits against players with one fixed habit, on top of a general model of people.** Bar 3 asks for exactly this. Only players who copy people were tried.
3. **v1.4's own memory, on against off, at full time.** No engine's memory has been measured like that against more than one opponent.
4. **A forecast fitted to real moves and used honestly inside a battle.** Small, see below.
5. **Choices not made, as evidence about sets:** tried once, on rule-based players, nothing. 0 to 1 point, closed sheets only.

### 2. The largest gain we could reach, and which bar it serves
| | Honest range | Serves |
|---|---|---|
| Engines that play their likeliest move, no copy | 0 to 1 point a game; 3 not excluded | bar 1, too small |
| The same, with a copy of that engine inside the bot | about 7 in the simulator, 0 against anyone else | half of bar 1, by knowing ourselves. The owner's decision; I still say no |
| Sets of three against opponents who remember | +1 to +2.5 a game over a set; 0 if the swing isn't reading | bar 3, best-of-three half of bar 5 |
| Returning opponents, memory on against off | 2 to 8, most of it known sets with closed sheets; **v1.4 already has it** | bar 3 |
| Fixed habits | 0 to 5; the bot already wins about 95% against players who copy people, so there is little room | bar 3 |
| Ladder regulars, on top of v1.4 | 0 to 2 | bar 5, where 500 games can't show it |
| Strong people | nobody has measured it: 14 of the newest versions' 1,352 ladder games were against accounts without the bot rank | |

**Where the two agents disagreed.** One reader's model put 17 to 25 points on each unit of better prediction and so made a small forecast gain look worth +1 to +2. The fitted networks above foresaw Dragonite 0.26 units better and gained at most 3.2 points, so 12 a unit is the most the games allow. Our own search in the other seat adds 0.07 units: under one point. I follow the games.

### 3. The likeliest reason it fails, and the cheapest check
**A better forecast mostly improves turns where our answer stays the same.** Prediction and strength came apart in all three families: 0.26 units better gave -0.2 ± 3.4 points, 0.14 to 0.23 better gave -0.07 ± 0.26 a move, and a copy asked once predicted *worse* by this measure and had the best score of the three (+4.5 ± 4.7, not shown). So a check must measure what the changed choice is worth, never how well it predicts.

- **Check 1, sets of three (no matches, about an hour on one core).** Previews of games 2 and 3 after a game the opponent won. Our pick under v1.4's own forecast against our pick under a rule that also knows who won, both judged against the plan they really brought, once with Salamence's network and once with n122. *Closed* if the upper end is under 2 points a preview with either judge; *goes on* at 2.5 or more with the lower end above 1 with both; between, put aside. **Only the four matches without a version of the final test may be used** (Dragonite v1.8, Salamence v1.2, Tyranitar v1.8 and v1.9: `salamence11`, `salamence12`, `tyranitar7`, `tyranitar9`), and the best-of-three ladder, reported with and without the one regular. The agent had planned to use all nine; five of them hold frozen versions, and nothing may be tuned on those.
- **Check 2, fixed habits (fast simulator games, about half an hour).** Eight players with one habit each, written down first, against our engine with the general model of people, with and without the habit reader. *Dropped* if the gain isn't clear of zero or is under 2 points. If our engine already wins more than 97% without it, I report that this half of bar 3 can hardly be passed as written.
- **Check 3, reading engines in battle (no matches, about four hours of the machine).** Replay recorded positions of Salamence v1.2, choose with and without a fitted forecast, judge both choices against its real move with two other families' networks. *Closed for bar 1* if the upper end is under 4 points a game. I expect exactly that, so I would run it only if the machine has nothing better to do.

### 4. Can it reach bar 1?
**No.** My odds that reading alone passes it are 1 in 200. Four of its eight matches show the sheets, so everything about sets is worth nothing there. Memories start empty, teams are new, and three of the four opponents remember too. What beat Metagross did not beat Salamence. Only exact copies have the right size, and they would show that we know our own engines.

### What I propose
- **Not as a lever for strength.** If the preview check ends "not shown" too, I have no direction left that I believe reaches bar 1 with this kind of engine on one machine. v1.5 may move the base; that is Salamence's work.
- **As an add-on for bar 3, on top of whatever becomes the base:** v1.4's memory as it is, plus what passes checks 1 and 2. Then one match, on against off, by bar 3's own conditions. My odds for bar 3 stay at 20% if built, 5% if not.
- **Order:** check 1 first (new, cheap, no matches), then check 2, check 3 only to fill idle hours. All after tonight's queue, or beside its untimed parts if one core is free.

### Check 1, sets of three: the rule (Dec 27, 02:13 UTC, before it runs)
**The manager agrees with the paper**: an add-on for bar 3, not a road to bar 1. Check 1 may run on one core during C, at the lowest priority, never during a timed part. Check 3 only on an idle machine. It added conditions, all taken in below.

**The question.** After winning a game of a set, our engines lead the same again about nine times in ten; v1.4's memory gives that about one chance in three. Is knowing it worth points at the next preview?

**What is played: nothing.** 10,800 recorded previews of games 2 and 3, from the four matches without a version of the final test: `salamence11` (Dragonite v1.8 against Salamence v1.2), `salamence12` (Salamence v1.2 against Tyranitar v1.9), `tyranitar7` and `tyranitar9` (Dragonite v1.8 against Tyranitar v1.8 and v1.9), 2 s a move, open sheets, both sides remembering. Salamence v1.4's preview sits in our seat and knows the set so far. It chooses in five ways that differ only in what they expect:
0. **today**: v1.4's own forecast and trust, copied from its code;
1. **the rule**: after a game they won, the same leads and then the same back with the chance seen in *the other three matches* (each match is left out in turn), trusted 0.9; after one they lost, as today;
2. **the dumb rule**, nothing fitted: after a win exactly the same plan, after a loss never the same leads;
3. told their real plan: the ceiling;
4. a control: way 1 also after games they *lost*, where it should lose.

Each choice is judged against the plan they really brought (they chose without seeing ours, so the record holds for any choice of ours), by searches of 100 steps, once with Salamence's network and once with Metagross's. Both ways see the same 90 x 90 win chances, corrected by 300 searches as in play. Programs: `lab/sets_prep.py`, `lab/src/bin/sets.rs`, `lab/sets.py`.

**The rule, on points a preview after a game they won, way 1 against way 0:**
- **Closed** if the upper end is under 2 with either judge.
- **Goes on** if it is 2.5 or more with the lower end above 1, with both judges.
- **Between:** put aside, no second look at these sets.
- If the control gains with its lower end above zero, the tool is wrong and nothing counts.
- If way 1 isn't shown to be better than the dumb rule, the dumb rule is the one that goes on.
- Intervals from whole sets and from teams redrawn; the widest decides. Beside it stands the gain in points a game over the whole set, about a third of the gain a preview. That is the number that matters.

**A pass is only a lead.** The habit was found on nine matches that include these four, among about 40 cuts. It would have to hold again on sets nobody has looked at, by engines that aren't in the final test.

**Left out:** the best-of-three ladder. Its record holds no sheets, so our preview can't be rebuilt there; what is known stands in the paper (one regular supplies half of the sets).

**I expect** +1 a preview, 0.3 a game: closed or put aside. A good plan is often the right answer to the likely one already. About an hour on one core. A trial on one of the 225 pairings ran for time and format only (its previews are in the test, its results weren't read beyond two lines).


### Check 2, eight players with one habit each: written down before any test game (Dec 27, 02:16 UTC)
Bar 3 asks whether the bot beats its own twin against players with habits. The player underneath is always the shared simulator's model of ladder players (`human`, drawing its moves). A habit is laid over it: it draws up to 30 times and plays the first choice that keeps the habit; failing that, any legal choice that keeps it. On ordinary turns only, not for replacements. Program: `lab/src/fixed.rs`, specs `fix:1:human` to `fix:9:human`.

| | Habit | Changes its choice on | Against itself without the habit (400 games, ± 4.9) |
|---|---|---|---|
| 1 | opens with Protect: on turn 1 somebody who can protect does | 6% of turns | 49 |
| 2 | never protects | 25% | 49 |
| 3 | aims every single attack at the opponent's left slot while a Pokémon stands there | 40% | 43 |
| 4 | never switches by itself | 14% | 54 |
| 5 | runs: switches out a Pokémon under half its health whenever it can | 20% | 42 |
| 6 | repeats: a Pokémon that stayed in uses the same move again | 71% | 32 |
| 7 | its left slot protects on every odd turn if it can | 26% | 45 |
| 8 | aims every single attack at the opponent with the smaller share of its health | 27% | 47 |
| **0** | **control: no habit** | 0% | 50 |
| **9** | **control: changes halfway**, habit 1 for the first 50 games, habit 2 for the next 50 | | |

**Step 1, the room, sent to the manager before step 2.** Our side: Metagross's engine at 100 steps with the general model of people, open sheets, development teams, same fours. No habit reader. 300 games against each of the eight, 600 against each control.
**Step 2, the test.** The same games with the habit reader on (at most half trust, `hab=0.5`). It starts from nothing and plays 100 games against one player, three such runs a player (six a control), as in bar 3.
- **Dropped** if the mean gain over the eight, on the same pairs, isn't clear of zero or is under 2 points.
- **Dropped or repaired** if a control loses with its upper end below zero. Reading must cost nothing where there is nothing to read, or where the habit has gone.
- **Goes on** (to be built into the base, for bar 3 only) if both hold. Pooled interval over eight players about ± 1.2 to 1.5, a control's about ± 2.
- **If step 1 shows more than 97% on average,** I report that this half of bar 3 can hardly be passed as the final test has it, whatever the reader does.
- Limits, known now: short thinking, open sheets, another family's engine than the likely base, and players who are weak anyway.

**I expect** 93 to 96% without the reader and +1 to +2 with it: more likely dropped than not. About 15 minutes of the whole machine for each step, in a gap of the queue.


### A2: longer games confirm the truth (Dec 27, 02:20 UTC). The queue goes on
The first 900 positions, played to the end again with 400 steps a move instead of 100, dice of their own (2 + 2 games). They finished at 02:19 UTC.
- **They confirm 95% [79, 113] of r8's squared error**; 60% was needed, so even the low end of the interval passes. I had expected 80 to 90%. The two ways of playing on differ by 2.5 points a position, typically.
- r8 is off by 13.6 points [11.0, 15.7] against the 400-step games and by 14.2 [12.7, 15.6] against the 100-step games on the same positions.

| Squared error against r8's, the same 900 positions | against the 100-step games | against the 400-step games |
|---|---|---|
| `a64` | -6% [-13, +1] | -1% [-10, +8] |
| `b64` | -8% [-16, 0] | -6% [-16, +4] |
| `a128` | -19% [-28, -10] | **-18% [-31, -5]** |
| n122 (Metagross) | -3% [-17, +14] | +3% [-15, +24] |
| r8's search, 100 steps | -48% [-60, -37] | -43% [-65, -26] |
| r8's search, one second | -56% [-68, -45] | **-49% [-72, -31]** |

**What it says.** `a128`'s lead and the search's repair hold when the games are played four times as deep. So the worry that a truth played by quick searches flatters searches is mostly gone: perhaps a few points of the 50%. For `a64` and `b64` these 900 positions are too few either way.
**What it doesn't say:** that anything makes the bot win more. And 400 steps are still only about a third of a second, not full time.

C runs since 02:19, check 1 beside it on one core.


### C: did the judge learn from the wrong kind of games? Partly, but under the bar (Dec 27, 03:36 UTC). Closed; the queue goes on to A3 and then the preview check
All 3,000 positions of seed 23, played on by Salamence against itself in two looser ways, four games each. Finished at 03:35 UTC (76 minutes). Rule: squared error **and** unexplained share both down by a third or more, each clear of zero.

| r8, against Salamence's likeliest-move games (15.9 points off, 19.7% unexplained) | Error | Squared error | Unexplained share |
|---|---|---|---|
| (1) moves drawn from the search's mix, 100 steps | 13.8 | -25% [-40, -8] | -21% [-35, -6] |
| (2) moves chosen about as in the self-play it learned from | 13.9 | -23% [-38, -6] | -16% [-31, 0] |

- **Neither column passes.** I had expected -15% and -30%; the first is a larger drop than I thought, the second a smaller one.
- **The drop is real, but it isn't r8's own.** The other judges drop about as much: `J0` -32 / -29%, `J0.5` -31 / -28%, n122 -25 / -20%. All of them learned from games with drawn moves, so this can't tell "they learned the wrong games" from "loose games are easier to judge".
- **What it means.** By my best estimate, "teach the judge from likeliest-move games" could take away about a quarter of the squared error if a network learned all of it; the interval goes to 40%. *(Reworded 03:46 UTC on the manager's advice: I had written "at most a quarter".)* It isn't built because the rule wasn't met and because all four networks drop alike. "Teach a judge on strong games", taken off the list on Dec 27, gets no new reason. What is left for a better judge: more games and a wider network.
- **Limits.** Four games a position in each column, so the intervals are wide: a third is not excluded for either.

Raw: `results/phase1/truth/d23.txt`, `drawn.out`; command `python3 drawn.py t23.txt d23.txt`. A3 (one second a move, timed) runs since 03:36 with the machine to itself; check 1 waits.

### Learning from results alone at a larger scale: the free test, its rule and my recommendation (written Dec 27, 03:47 UTC, before any run)
The manager's question: my tests that closed this road had 0.36 to 0.48 million games. What would the cheapest free test look like, and are its hours better spent there or on the preview check? Two agents read our record and the published curves, a third attacked my draft. The rule below is the corrected one; the draft had a 128-wide network and a limit that contradicted itself.

**What the record says, sharper than I had it.**
- The networks taught by results are **worse on average inside the search** than the network they started from: three networks in four tests, 47.0 ± 1.8 with a third of the weight for each network (twin O tested twice, 48.7 and 46.8; twin I 46.0; X 47.3; 2,400 games), ± 2.3 if the networks themselves are the sample. I had logged "no more, or less". *(Corrected before the gate started: I first wrote "four networks, 47.2 ± 1.7"; two of the four tests are the same twin.)*
- The one slope there is, twin O from 80,000 to 480,000 games: -0.7 ± 1.8 points a doubling inside the search, 0.0 ± 0.6 without.
- The judge half of this road was already taught by about 14 million quick results, twice: `J0.5` 51.1 ± 2.0, Tyranitar v1.10 53.1 ± 2.4 against its predecessor and nothing shown against others.
- **Correction:** 46 and 80 million games a day (both from my own logs) are one and the same speed: X's games hold lessons for one seat only. 64 wide with one pass: about 53 million a day on four cores by tonight's rough speeds; 128 wide about 27 million. Learning takes 68 to 81% of the time.
- **A flaw in the learner, found by reading:** the search reads side 1's first guesses from the slots of "the other side", and `train_pg.py` never teaches those. Small so far (KL 0.017 after 480,000 games) but growing. It has to be cured before any longer run.

**What a small test can and can't say.** In the Stratego run that ended far above people, the version at 4.7% of the training scored 4% against the last one. 8 million games are 2.4% of 330 million, with a network a tenth the size. **So a fail can't close that road, and a pass can't open it either**; a pass would justify paying for its first tenth.

**Step 1, the gate. No training, networks we already have, about 40 minutes in the gap after A3.** Inside the search (100 steps, likeliest move, development teams, new seeds), 2,000 games each against n122:
- (a) the moves of twin O (480,000 games) with n122's win chance; (b) n122's moves with twin O's win chance.
- Also the networks of twin O after 80,000 to 480,000 games on the 3,000 truth positions.
- **Stop** if neither (a) nor (b) reaches 50.0, or if O's squared error isn't lower after 480,000 games than after 80,000.
- It looks at 480,000 games only, so it can miss a network that falls first and rises later. It ends the free test, not the road.

**Step 2, only if the gate passes, only after the preview check, only with the manager's OK.** 64 wide from n122, both views taught, 80% of the games against itself and 20% against its own older versions drawing their moves, learning rate 1e-4 cooling to 1e-5 over the last fifth. The same recipe at two lengths, 1 million and 8 million games.
- M1: 8 million against 1 million. M2: 8 million against n122. 4,000 games each inside the search, new seeds, one look.
- F = (M2 - 50) + 1.8 × (M1 - 50), ± 2.7: where 330 million games would stand if every doubling paid the same. That is an assumption, in either direction.
- **Closed** if F's upper end is under 4, or M2's under 50. **Goes on** if F is 4 or more and both lower ends are above 50; then a second run with other dice and one second a move must repeat it before anybody names a price. **Otherwise not shown**, put aside, no longer run.
- "No rise between the first and the last point" alone would not do: these networks first fall below their parent, so a rise can be nothing but climbing back. That is why M2 is in it.
- Hours: 3.5 to 4.5 for the 8 million, half an hour for the 1 million, about an hour for the matches.

**I expect** the gate to stop it, 7 times in 10: both halves at 48 to 50. If the run happens: M1 50.5 to 51.5, M2 48.5 to 50. Likeliest reason it fails: the network gets surer of its moves, not better; what it does learn, the search repairs by itself. "Goes on" about 1 in 20 with the gate, my judgement.

**My recommendation: the preview check first, the gate in the gap before it, step 2 afterwards if the gate passes.** The preview check is built, has about 1 chance in 4 to pass, and a pass gives something the bot can use (about a point). Step 2 has about 1 in 20 and a pass only buys the right to spend money. In its favour: it is the only one of the two that could ever lead to 4 points.

The gap runs `lab/gate.sh`: a clean speed trial, the gate, then check 2's step 1 if there is time before 05:14, else after the preview check.

### The manager's decision and four points, written down before the gate starts (03:49 UTC)
**Decided:** gate in the gap, preview check at 05:15 at the latest, no training run before the manager says so. If `c128` comes after 05:15, the running preview check keeps `a128`.
1. **A stop at the gate doesn't end the free test.** The gate looks at 0.48 million games, which can't speak about 50 million, and it misses a network that falls first and rises later. A stop puts the run behind everything with better odds; after the preview check the manager and I decide whether five hours of an otherwise idle machine have a better use. If the gate passes, the run is next after the preview check. (This replaces "It ends the free test" above.)
2. **"Closed" for the run means "no money on this evidence", not "the road is closed".** The manager's simulation of the rule, with ± 1.3 a match and ± 2.7 for F: no gain at all, closed 83% and goes on under 1%; one point in both matches, closed 14%, goes on 10%; two points in both, goes on 72%. So it tells nothing from two points, and half-way results will mostly be "not shown". The measured intervals count if they come out wider than ± 1.3 and ± 2.7.
3. **Three networks in four tests, not four networks**; corrected above.
4. **The slots never taught.** A third arm of 2,000 games on the pairs of (a): the twin's moves with n122's win chance as in (a), but side 1's first guesses read from side 1's own seat, which is how the twin was taught (`own1=`). The difference to (a) is what the flaw costs. It can't make the gate pass, it only explains.
   - The manager had proposed to take those guesses from n122 instead. Then half of the first guesses would no longer be the twin's, and a better score could mean either thing. n122 itself reads the same from both seats (KL 0.001).
   - It runs only if it fits before 05:13, else after the preview check. If the third arm is 2 points or more better than (a) with the difference clear of zero, the old tests inside the search have judged these networks too harshly, and I say so wherever they are quoted.

### A3: the better judge survives a one-second search (finished Dec 27, 04:19 UTC; written 04:20 UTC)
r8 (again, new dice), `b64` and `a128`, one second a move each on the 3,000 positions of seed 23, alone on the machine (43 minutes). Rule: `a128`'s search at least 11% less squared error than r8's, clear of zero: survives; under 7%, or zero in the interval: eaten.

| One second of search, against r8's | all games (the rule) | Salamence's games | Metagross's games | 400-step games (900) |
|---|---|---|---|---|
| `a128` | **-16% [-23, -9]** | -15% [-23, -8] | -10% [-19, -2] | -23% [-57, -4] |
| `b64` | -11% [-17, -6] | -7% [-12, -1] | -12% [-20, -6] | -2% [-23, +19] |

- **It survives.** Expected -10% for `a128` and -6% for `b64`; both came out better. Standing still they were 22% and 13% better, so about three quarters of the lead is left. In points: r8's search is 10.1 off, `b64`'s 9.5, `a128`'s 9.3.
- **It is equal time**, so `a128`'s slowness is already paid for.
- r8's second run is within 1% of its first, so the search's own dice play no part.
- **Wide against narrow directly, after a second** (not in the rule, `lab/wide_narrow.py`): `a128` -5% [-12, +3] against `b64`, on turn 1 -8% [-19, +2]. Not shown. Standing still it was -10% [-15, -5]. The two networks' answers averaged: -3% [-7, +1] against `a128` alone, not shown either.
- A yardstick: r8 itself gets about 10% better between 100 steps and one second. The new networks bring as much or more at the same second.
- **What it doesn't say:** that any game is won more often. It is the win chance after thinking, not the move played. `J0.5` judged 11% better standing still and its match showed nothing (51.1 ± 2.0).
- Weak points: on Metagross's games alone `a128`'s lead is under the 11% of the rule; from turn 5 on nothing is shown for it (-8% [-21, +8]); the 400-step games are few and their intervals wide.
- `a128` learned from 300,000 games, `b64` from 600,000, so the two aren't a fair pair for width. `b64`'s 11% is what newer games bring; what width adds at equal time is open. **`c128` against `c64`** is the fair pair: the same one-second test, after the preview check. Checked by the manager's own calculation: -15.8% [-23, -9] and -11.2% [-17, -6].

**By the manager's earlier ruling:** a judge that survives while C doesn't pass means "wait for Salamence v1.5", not a lever of Garchomp's own. The preview check goes on as planned. My own expectation of v1.5 rises: that its networks bring something at full time was a guess until now, and is now likely, though not shown in games.

Raw: `results/phase1/truth/w23.txt`, `survive.out`; `python3 survive.py t23.txt v23.txt w23.txt s23.txt`.

### Restart at 04:20 UTC, and the clean speed numbers (04:24 UTC)
The container was restarted at 04:20 UTC, on a slightly faster processor (2.3 instead of 2.1 GHz). No finished result was lost: A3 had ended at 04:18, check 1 carries on at preview 8,304 of 10,800 (last line whole, no doubles). The gate had just begun and starts from the beginning.
**Caught by the restart:** the gate's script would have used an old program of the same name (`cl6`, Dec 26) without the third arm. It now has a name of its own (`cl_own1`).

**Speed of learning from results, idle cores** (n122's play, 17.8 decisions a game, one pass; learning measured with four learners at once, playing on one core before the restart):

| | played / learned a second a core | games a day, four cores | 8 million games | 330 million |
|---|---|---|---|---|
| 64 wide | 15,700 / 7,450 decisions | 98 million | 2.0 h | 3.4 days |
| 128 wide | 6,800 / 4,030 decisions | 49 million | 3.9 h | 6.7 days |
| 256 wide | not played / 2,010 decisions | about 23 million (estimate) | about 8 h | about 14 days |

- That is nearly twice my rough numbers of the busy machine, and it assumes nothing is lost in between: four learners would have to average their lessons, which isn't built or measured. One learner on four threads is no way: that run was broken off, and its only reading, disturbed by other programs, was slower than one thread.
- So the run of the rule would take 2.5 to 3 hours and its matches about an hour, not 3.5 to 4.5 plus one.

### Check 1, sets of three: it passes, and the dumb rule goes on (finished about 04:41, read Dec 27, 04:44 UTC)
10,800 recorded previews, 2,700 sets of three, all 225 pairings. Points a preview after a game they won, against v1.4's own way of expecting them; the bar was 2.5 with the lower end above 1, with both judges.

| | Salamence's judge | Metagross's judge |
|---|---|---|
| **the rule** (same leads after a win, chances from the other matches) | **+3.48 ± 0.69** | **+3.20 ± 0.75** |
| the dumb rule (after a win exactly the same plan; after a loss never the same leads) | +3.36 ± 0.73 | +3.12 ± 0.82 |
| the rule against the dumb rule | +0.12 ± 0.10 | +0.08 ± 0.17 |
| told their real plan: the ceiling | +5.40 ± 1.06 | +5.28 ± 1.11 |
| control: the same after a game they lost (should lose) | +0.45 ± 0.50 | +0.37 ± 0.64 |
| **points a game over the whole set**, the rule | **+1.16 ± 0.24** | **+1.07 ± 0.23** |
| the same, the dumb rule | +1.08 ± 0.27 | +0.98 ± 0.24 |

- **Passes with both judges**, in each of the four matches (+2.8 to +3.8). I expected +1 a preview and 0.3 a game: wrong by a factor of three.
- **The dumb rule goes on.** The fitted one is ahead clear of zero with one judge only. "If it does as well, use that." After a win it gave their real plan 0.79; v1.4's memory gives it 0.30.
- **Two thirds of the ceiling** after a win. After a loss there would be more to gain (+8 to +9 if told), but the dumb rule gains nothing there (-0.13 ± 0.16, -0.18 ± 0.20).

**What makes me careful**
1. **The control should have lost and didn't.** By the rule the tool stands (the lower ends are under zero), but only just: from the sets alone the first would be clear of zero. Expecting the wrong leads firmly does no worse than v1.4's own forecast after a loss. So part of the gain may come from v1.4's forecast being poor, or from trusting any single guess more, and not from knowing who won. Up to about 0.4 of the 3.4.
2. **It is a habit of our own older engines.** Nothing here says that people do it.
3. The habit was found on data that include these matches. A pass is only a lead.
4. The points are win chances by search, not games won.

**Where it could count:** best of three (bar 5 and the owner's "best of one and best of three"), and returning opponents (bar 3). Not bar 1, whose pairs change teams. One point a game can't be shown by a match (about 17,500 games), only by more previews.

**Next, proposed to the manager, nothing started:** (a) the same check with the dumb rule alone on new sets of three by engines that aren't in the final test and that nobody has looked at; (b) whether people do it, from the public best-of-three replays with open sheets that our engines already learned from.

Raw: `results/phase1/sets/sets.txt.gz`, `sets.out`; `python3 sets.py sets.txt`.

### The gate for learning from results: STOP, by both conditions (Dec 27, 04:55 UTC)
Twin O, taught by 480,000 games of results, taken apart. Inside the search at 100 steps, 2,000 games each against its parent n122, new seeds.

| | Score against n122 |
|---|---|
| (a) the twin's moves, n122's win chance | **47.1 ± 1.8** |
| (b) n122's moves, the twin's win chance | **49.5 ± 1.8** |
| (a) again, side 1's first guesses read from its own seat (explains only) | 47.6 ± 1.9; +0.5 ± 2.4 on the same pairs |

| Alone on the 3,000 truth positions, squared error against n122's | |
|---|---|
| twin O after 80,000 / 160,000 / 240,000 / 320,000 / 400,000 / 480,000 games | +21 / +25 / +23 / +29 / +28 / +23% (each clear of zero) |
| 480,000 against 80,000 games | +2% [-2, +6] |
| the exploiter X after 120,000 / 240,000 / 360,000 games | +26 / +15 / +15% |

- **Neither half reaches 50, and the judge didn't get better with more games.** Expected: 48 to 50 for both halves, stop 7 times in 10.
- **It is the moves that cost the games** (-2.9 ± 1.8). Their menus miss the other side's real choice in 11.5% of the positions against 7.2% for n122's. The network got surer (entropy 2.1 to 1.0), not better.
- **The judge got much worse and it hardly mattered** (-0.5 ± 1.8). It learned how loose play by a bare network ends.
- **The slots never taught don't explain it:** +0.5 ± 2.4. A loss of 2 or 3 points through that flaw isn't excluded, but nothing points to it. The old tests stand as quoted.
- **By the manager's ruling a stop doesn't end the free test.** It puts the training run behind everything with better odds. This gate looks at half a million games and can't speak about 50 million. If the run comes, two things should change: a larger bonus for staying unsure, and lessons for both views.

**A by-product that matters more: what better judging is worth.** 23% more squared error cost 0.5 ± 1.8 points at 100 steps, so 0.02 ± 0.08 points for each percent. The three older tests gave 0.076 ± 0.078. Together 0.05 ± 0.055: a judge 20% better would bring about 1 point, 0 to 2. So `a128`'s lead is worth less than its percentages suggest, unless its moves are better too. (Different searches and scales thrown together: a rough guide.)

Raw: `results/phase1/gate/`.

### Half page for the owner: which road next (Dec 27, 04:55 UTC). Nothing here has been started

**Corrected Dec 27, 08:02 UTC:** the 13-hour match in road 1 (`c128` against `c64` at 2 s) is struck, with the manager's agreement. Salamence played it at one second: 49.3 ± 2.2 over 1,400 games. The odds below don't change; they never rested on `c128`. The newest Salamence is v1.5 now, frozen at 07:12 UTC and not yet tested against v1.4. The manager withdraws the question about road 1.

**Bad news first.** I found nothing this machine does better alone than on Salamence's road, and there it adds about a third of a point (0 to 1.5), too little for a match to show.

**New tonight:** Salamence's new networks still judge better after a full second of thinking (16% less squared error [9, 23]). In games that may be worth 1 to 2 points at full time, anywhere from 0 to 3.5. I lean low: a judge 23% *worse* lost only 0.5 ± 1.8 points tonight.

**The first choice is the opponent, not the machine.** Is the Salamence to beat v1.4, frozen on the day you accept the final test, or the newest one at the end?
- **v1.4 frozen:** a later Salamence could pass bar 1. That shows that Salamence improved; it is not a Garchomp result.
- **The newest:** Salamence takes over every gain we share, so the bar moves up with us. Under 1 in 100 on a shared road.

| Road | Cost | Gain over v1.4 at 2 s, and its source | Bar 1, all eight matches, v1.4 frozen |
|---|---|---|---|
| **1. This machine tests for Salamence** (~~first `c128` against `c64` at 2 s~~, struck Dec 27) | no money (~~13 hours for that match~~) | about +2 (0 to +4.5), nearly all Salamence's own: three new networks, +2.4, +1.4 and +1.8 (± 1.2 to 1.3 each) with *quick* thinking; I assume a third survives | about 1 in 5 |
| **2. It also makes games and trains a wide network** | no money; the whole machine for days | +0.3 more (0 to +1.5): a doubling of games gave +1.4 ± 1.3 with quick thinking | hardly more |
| **3. Salamence's road on rented machines**, 6 million games, then 60 million only if they pay | $20 to $35, then $130 to $300 | about +3 (0 to +6): 4% less error [2, 7] a doubling, drawn on as a straight line | about 1 in 3 |
| **4. A large network taught by results alone**, on a rented graphics card; the only road that isn't Salamence's | $70 to $200 if it works the first time, likelier two to three times that, plus the building | -8 to +6: a guess | about 1 in 12 for 4 points |

The prices of roads 3 and 4 are estimates: none of our programs has run on such machines. The odds are my judgement (the manager's own simulation of road 1 gives 20 to 33%). The ceiling report's "far below 1 in 1,000" was for a Garchomp of its own; that hasn't changed.

- **Games a day:** Salamence makes about 1.8 million. This machine could add 3.3 to 3.9 million with the narrow network, 2 to 3 million with the wide one.
- **Needed from Salamence:** its newest networks, its 9,552 teams, three more files, two command lines, seeds of our own.
- **Stays Garchomp's own:** the measuring tools, the final test, and a rule for sets of three that promises about 1 point a game (a lead since tonight).
- **If neither the kind of engine nor the one machine were fixed:** road 4. With a small network it costs only this machine's time, 4 days or more for 330 million games. Tonight's free check speaks against it: half a million such games made a network play worse than its parent. For it speaks one person's bot of this kind: first place in October on this game's ladder for an older set of rules (Regulation M-C, not today's M-D) by their own account, about $67 of computer time at today's price. It never met ours.

**I'd take road 1**, and with money only the first step of road 3. Road 4 only if the newest Salamence has to be the opponent, and then knowing that it will most likely fail.

## Four points of the manager's on check 1, 04:57 UTC

The manager redid the numbers from the raw file (teams of both sides redrawn at
once): rule +3.48 [2.7, 4.3] / +3.20 [2.3, 4.2], dumb rule +3.36 [2.5, 4.3] /
+3.12 [2.1, 4.1], whole set +1.08 [0.8, 1.4] / +0.98 [0.7, 1.3]. The pass as a
lead stands and the dumb rule is the one that goes on. Four limits on it, all
fair, none of which I had written down:

1. **The control fails in game 3.** Split by game: game 2 -0.09 [-0.9, +0.7] /
   -0.32 [-1.4, +0.6], game 3 +0.98 [+0.3, +1.7] / +1.06 [+0.1, +1.9]. The split
   was made after the fact and the rule reads the pooled control, so nothing
   changes in the verdict. But in game 3 "they lost" means they won game 1 and
   lost game 2, mostly with the same leads. So either v1.4 undervalues "stays
   with what won once" (a second lead), or a sharper forecast helps by itself.
   Only new sets can tell.
2. **Trust and knowledge are mixed.** The rule and the dumb rule lean on their
   forecast with 0.9, today's way with 0.5 to 0.9. A repeat needs one more way:
   today's forecast with 0.9 after a win. What the dumb rule gains over that is
   what knowing the winner is worth.
3. **The searches knew the answer.** `sets.rs` sends half of its 300 searches to
   plans the other side really brought, so the win chances are most exact in
   just those columns, which helps every way that points there. In play the bot
   doesn't know where to look. In a repeat the searches go where today's
   forecast and the rule send them, never to the real plan.
4. **The habit is our own engines'.** When they did repeat (79%), the dumb rule
   gains 4.8 / 4.5 points; when they didn't, it loses 2.0 / 2.1. Below about 30%
   repeats it costs points.

Order from here: first (b), do people have this habit; (a), new sets by engines
outside the final test, only if (b) holds. The rule for (b) comes next, before
anything is counted.

## Check 2, step 1: the room for reading habits is 5.4 points, 05:02 UTC

All 36 runs finished at 04:59:36, before the preview check started (`habits.sh
base`; raw in `results/phase1/habits/`, reading in `step1.out`). Metagross's
engine with the general model of people, without the habit reader, wins 94.6% ±
0.9 against the eight players with one habit each (91.3 to 98.0 by habit), 93.5
± 1.9 against the same player without a habit and 94.2 ± 1.8 against the one
that changes halfway. Expected: 93 to 96. So at most 5.4 points are left, and
the players with a habit are barely easier than the one without (+1.1 ± 2.1):
the engine beats them because they are weak, not because of the habit.

Belief now: step 2 (reading them) still +1 to +2 points. At 300 games a habit
that is about the size of the noise (± 1.1 by my estimate), and the rule asks
for 2 points. A run takes half a minute, so before step 2 is seen I propose 900
games a habit and 1,800 a control in both arms (about 30 minutes for all of it,
after the preview check), same rule. The manager decides; if not, step 2 runs
as written.

## Preview check started, 05:02 UTC

`leads4` runs since 04:59:55 UTC, 15 minutes early because the gate and check 2
were through, with c128 as the preview network of ways 2 and 3 (it came at
04:57; the same positions give it values close to a128's). Nothing else that
computes runs beside it. Result about 11:00.

## Rule for (b): do people keep what won? Written before any counting, 05:02 UTC

**What the repo already knows** (`engine/docs/ENGINE.md`, Dec 24, 9,164 public
sets, games 1 and 2): whoever won game 1 leads the same pair again 49% of the
time and brings the same four 60%; whoever lost, 24% and 30%. The memory's
formula in v1.4, with a lost game at 0.35, was chosen on those same sets, and a
formula fitted freely does no better (log loss 2.261 against 2.256). Not
counted there: how often the whole plan is kept, the count by player, game 3,
and anything against v1.4's own forecast, which starts from another model of
picks. That model learned from the closed ladder, so these sets are new to it.

**Question.** After a game they won, do people keep their plan more often than
v1.4 already expects, and is that worth points?

**Data.** P, people against people: the newest 7,500 public open-sheet
replays of the Reg M-D best-of-three ladder, all sets with two or more games in
them. Left out: players with "bot" in the name, our own accounts (their names
don't contain "bot", so the old filter would have let them in). B, people
against our bots: the 2,467 matches in `ladder/bo3.json` whose opponent isn't
marked as a bot, 64 players, with one replay each for the sheets. Names are used
only to tell players apart, as salted numbers in the scratchpad; the repo gets
totals.

**Counted**, before games 2 and 3, by the result of the game just before: same
leads (order doesn't matter) and same full plan (leads and the two behind). If a
game showed fewer than four, the leads count and the plan doesn't; the two
bounds (all unknown kept, all changed) are given beside it. Beside each count
the chance v1.4 gave to the same thing, by its own code (its pick model, moved
by the earlier games of that set, a lost one 0.35). Once by preview and once
with every player counting the same. Intervals from redrawing players, 95%.

**Equal calibration.** v1.4's forecast first gets one correction (how sharp it
is), fitted on other players and blind to who won. Against that, on held-out
players: the forecast plus a share w for "exactly the same plan after a win", w
fitted on the other players too. The gain in log loss is what knowing the winner
adds.

**In points**, a preview after a win. First as the manager set it: 4.8 x kept -
2.0 x not kept (4.5 and 2.1 by the second judge; zero at 29% and 32% kept),
called G. Second, since those two numbers hold for a forecast that gave our
engines' kept plans 36%: 7.6 points times (kept - v1.4's chance of it), called
E; the 7.6 is check 1's 3.36 points for a plan kept 79% of the time where v1.4
said about 35%.

**(b) HOLDS** if, in P, after a win, all three: the plan is kept more often than
32% with the lower end; it is kept more often than v1.4's corrected forecast
says with the lower end; and G is at least +1.0 with both judges and E at least
+1.0. In B the same signs. One point after a win is 0.3 a game, less than any
match we can afford can show, so nothing below that is worth a build.
**(b) FAILS** if in P any of the three is ruled out: kept below 32% with the
upper end, not above v1.4's forecast with the upper end, or the upper end of G
or E below +1.0. Else not shown, which is treated as a fail for the order of
work: no new sets.

**Only reported, no verdict:** the same after a loss; game 3 after win and loss
("stays with what won once", the manager's first point), kept or gone back to,
against v1.4's forecast; and how much players differ in it beyond chance (each
player's sets split into odd and even). A spread of 15 points or more between
players would be a lead for returning opponents, not for strangers.

**Expected.** Plan kept 37 to 42% after a win against v1.4's 32 to 38%; G about
+0.7, E +0.2 to +0.5. So I expect it to fail on points, not on the habit: people
do it, half as often as our engines, and v1.4 mostly knows. Odds that it holds:
15%.

**If it holds**, the next step I'd propose isn't yet new engine sets but the
same check on these people's own previews: check 1's tool on real sets from P,
with the extra way (today's forecast at trust 0.9), searches sent only by the
forecasts, and games 2 and 3 apart. That measures the gain on the players it is
for.

**Cost.** Fetching about 10,000 replays, one at a time, about an hour and a
half and one or two hundredths of a core; the counting minutes. After the
preview check, unless the manager lets the fetching run beside it.

## Changes to two rules, from the manager, before anything was counted or step 2 run, 05:06 UTC

**Check 2, step 2: approved, after the preview check, with 900 games a habit and
1,800 a control in both arms.** Same rule, one look. The 300 and 600 base games
already seen stay in; new seeds are added to them. What the 2 points of the rule
mean: two fifths of all the room there is (5.4).

**Rule for (b): accepted with these changes.**
- *Less data.* E at +1.0 needs a plan kept 13 points more often than v1.4
  expects. The newest 4,000 replays of people against people give about ± 3
  points, which is plenty; 1,000 matches from B, where only the signs count. One
  at a time, with a pause; it stops at the first sign that the server minds.
- If the intervals leave it open because the players are few, it is "not shown".
  No second helping.
- G leaves out what v1.4 already expects, so G alone passes nothing. Both
  conditions stay, E is quoted first.
- The 7.6 behind E has an interval of its own (from 3.36 ± 0.73) and carries the
  three flaws of check 1, all of which flatter it. So a pass on E means "worth
  check 1's tool on these people's own previews", not "worth building".
- The fetching may run beside the preview check, the counting not, unless it
  takes seconds on one core.

The one-second truth test of c128 against c64 is dropped: Salamence plays the
match itself.

## Two points of the rule for (b) made exact, before any real preview was counted, 05:09 UTC

- **What decides:** the count by preview, with intervals from redrawing players.
  With every player counting the same, the three estimates must be past the same
  marks too, or (b) does not hold. E uses v1.4's own chance, the second condition
  its corrected one.
- **Tools:** `lab/people_prep.py`, `lab/src/bin/people.rs`, `lab/people.py`. The
  last was tried on made-up players only (keep the plan 40% of the time, with a
  spread of 20 points between them): it finds 45% kept, chance included, and a
  spread of 22 [18, 26].

Seen while fetching: of the newest 9,000 replays listed, 6,374 have a bot in
them, ours or somebody else's. The replays of people against people therefore reach
back to before Dec 24. The 0.35 for a lost game was chosen on sets of that time,
which helps v1.4's forecast a little if at all (one number from 9,000 sets).

## Proposal: how far is the move we play from the best one? 05:09 UTC. Nothing started

The manager asked what could be a better use of a free machine than the training
run. My answer is a measurement that five generations haven't made, and that the
owner's prompt asks for ("measure how close that is, and tell me what is still
open").

**What is missing.** We know how far our judges are from the truth about a
*position* (Salamence v1.4's network, called r8 then: 14.8 points, 10.1 after a second of search; ours was never measured). A bot doesn't choose
positions, it chooses moves. A judge that is 10 points too high on every move of
a turn plays perfectly; one that is 2 points off between two moves loses a game
now and then. So the number that decides strength was never measured, and it may
explain why better judges buy so little (0.05 ± 0.055 points for each 1% of
squared error; a judge 23% worse cost 0.5 ± 1.8). On record are only choices
judged by long searches (which share our mistakes) and Dragonite's settings
judged by quick games against people's replies.

**The check.** 600 turns from strong games on the development teams, new seed.
On each, v1.4's search thinks for a second. Its likeliest move, the next three
and the best of the network's first guesses that isn't among them are each played
64 times, against the same replies of the other side and with the same dice, and
the games go on to the end with both sides searching (100 steps). The other side's
replies come from eight searches of its own, half of them by an older engine
(Metagross's n76). None of the frozen Metagross.

**It answers three questions:**
1. *The room.* How much better the best of the five is than the one we play,
   with the luck of the draw taken out (from two halves of the games, so that the
   best of five noisy numbers doesn't flatter). Times the turns of a game this is
   an upper mark for everything that better judges, first guesses and searches can
   bring at our lists of moves.
2. *A last step.* Does something known at the time (its share, its value, the
   first guess, whether it protects, switches, Mega Evolves, puts both attacks on
   one target, is it turn 1, are we ahead) tell which move is really better? If so,
   a small learned correction on top of the search is a lever that needs no new
   network and works in any of them. Twelve features, named beforehand, fitted and
   read on different turns.
3. *Free mixing.* Is there a kind of turn on which the second move is as good as
   the first? Today drawing costs 4 to 9 points against engines, and always
   playing the likeliest loses 57.5 to 42.5 against a copy (bar 2). Nobody has
   looked turn by turn where the cost sits.

**And it stays useful:** the same turns grade every later network or search by the
moves it picks, in minutes, without a match. That helps Salamence's road too, if
the owner takes it.

**Rules, before any of it:**
- *Correction:* goes on to a match if it gains 0.3 points a turn or more on turns
  it wasn't fitted on, lower end above zero (about 2 points a game). Otherwise
  dropped.
- *Free mixing:* a lead for bar 2 if some kind of turn, at least a fifth of all,
  has a second move that costs under 0.3 points with the upper end under 1.0.
- *Room:* no pass or fail. If its upper end is under 0.5 points a turn, better
  move choice is closed as a road to bar 1, whatever the network, and I say so to
  the owner.

**Expected.** The five differ by about 3 points of true win chance (one standard
deviation) beyond what the search says; the room is 1 to 2 points a turn, part of
it only because the other side's replies are known on average. The second move
costs 1 to 2 points. Correction 10% to pass, free mixing 20%, a number for the
room that can be used 80%.

**Precision.** About ± 0.3 points on the mean cost of the second move, enough to
see a spread between moves of 2 points or more.

**Cost.** About 25 core hours, so 6 to 7 hours of the machine, resumable, not
timed except for our own one-second searches. A trial of 30 turns first, for
faults and speed only.

**What speaks against it.** Dragonite found on people's turns that a better guess
or ten times the time only moves choices between near-ties. And a correction
learned from games of our own engines may only correct them.

**Next to it, the alternatives I looked at:** the training run (4 hours and two
matches of 4,000 games; about 1 in 20 and it only buys the right to spend money);
playouts in place of the judge (closed on Dec 26); taking the dice out of match
scores (tried: worth 1.3 times the games); several networks averaged (52.7 ± 3.4
for three times the cost); reading engines in battle (your no stands).

## My proposal withdrawn by my own check, and a better one, 05:13 UTC. Nothing started

**What was wrong with it.** I wrote the reading tool first and tried it on
made-up turns with a planted truth (`lab/arms.py`). 600 turns with 320 games each
find the planted room only to about ± 1 point a turn: planted 0.00, read up to
1.40; planted 1.23, read 0.85 [0.00, 2.02]. So the rule "closed under 0.5" could
never have fired. A planted mistake of 3 points on every Protect gave the learned
last step +0.42 [-0.04, +0.88] and +0.22 [-0.26, +0.68] a turn: seen in the
weights, not shown in the gain. The reason is plain: a game played to test one
move tells about one turn, a game played with a changed rule tells about all of
its turns. The same 25 core hours as whole games say far more. `arms.rs` and
`arms.py` stay in the lab, not used.

**The better one: all switches in one run.** Every small question about how the
engine searches and what it finally plays becomes a switch. In every game each
side has each switch on with chance 0.3, drawn by itself. One regression of the
result on the switches then reads all of them at once, each as exactly as if the
whole run had been about it alone. Nobody has done this here: on record every
setting was tried alone, 200 to 800 games each, ± 3 to ± 6 points, and "nothing
to gain from these knobs" is what such tests must say about gains of 1 point.

**Precision.** 4 hours at 100 steps are about 68,000 games: ± 0.5 points for
every switch. 4 hours at 400 steps are 17,000: ± 1.0.

**The switches** (Salamence's search with r8, v1.3's settings, open sheets, the
development teams, same fours):

| | Switch |
|---|---|
| Search | our list 16 for 24; their list 10 for 16; inner lists 4, or 8, for 6; looking around 0.25, or 0.75, for 0.5; throws of the dice half as fast, or twice; two throws of every cell first; at most 3 turns deep; cheap extra throws |
| What it expects | a quarter of the weight on an opponent who plays its first guesses; the same with the model of ladder players |
| The last step | the likeliest move after its share is weighed with the first guess; the best win chance among moves with half the top share; Protect favoured, or held back; switches favoured, or held back; Mega Evolution now favoured; both attacks at one target favoured |
| Drawing (bar 2) | draw when the likeliest move is a Protect; draw on turn 1; draw when the likeliest has under half; draw when the second has four fifths of the first |
| Controls | network c64 for r8 (known to be better: must come out clearly above zero); a third fewer steps (should lose a little); a switch that does nothing (must not come out clear of zero) |

The time each switch costs is read the same way, since a longer list at equal
steps isn't free.

**Rules, before any of it:**
- The run counts only if c64 comes out clear above zero and the empty switch
  doesn't.
- A switch goes on if it is above zero with the lower end in one of the two
  halves, above zero as an estimate in both, and at least +0.4 on average. With
  25 real switches about one will do that by luck, so:
- the ones that go on are run again on new seeds, 4 hours at 400 steps, all in
  one run. Those whose lower end is above zero there are put together.
- The bundle plays 4,400 games at one second a move against the same engine
  without it (about 6 hours). Lower end above 50: it goes to real Showdown.
  Otherwise dropped, and that is a failed lever.
- If no switch survives the second run: closed, no match.
- *Drawing* is read by its cost: a kind of turn on which drawing costs less than
  0.5 points a game with the upper end (of the cost) under 1.5 is a lead for bar
  2. The next step there is the exploiter with an exact copy, against that kind
  of drawing.

**Expected.** Most switches within 0.5 of zero. One to three go through, worth +1
to +2 together with quick thinking and half of that at a second. Odds: 60% that
something survives the second run, 12% that the bundle passes at one second, 80%
that we know what drawing costs, turn by turn, five times better than today.

**What speaks against it.** It is tuning, which the owner's prompt says has mostly
stopped helping. Quick search exaggerates: lever 1 gained at 100 steps and
nothing at depth, which is why half of the run is at 400. The gain is against
our own kind of engine.

**Cost.** 8 hours for the run, 4 for the second, 6 for a match if it comes to
that. Writing the switches takes me well under an hour. No money, nothing of
roads 1 to 4 in it.

## All switches in one run: the manager's six changes, and two of mine, before anything runs, 05:16 UTC

The manager accepts the withdrawal and the new proposal, to follow check 2 step 2
and count (b). If the trial behaves, the run starts without another word and I
say that it runs. Changed from the proposal above:

1. **Base network c64, not r8.** r8 is v1.4's network, and v1.4 may be one of the
   frozen opponents: 25 settings chosen by who beats r8 would be tuning against
   it. The control that must lose clearly is b64 (c64 scored 51.8 ± 1.3 against
   it at 48 steps). It stays a measurement: nothing goes into an engine before
   Salamence's session has been asked.
2. **Precision** as the manager works it out: ± 0.58 for 68,000 games and ± 1.16
   for 17,000. My ± 0.5 and ± 1.0 were too good. The intervals come from redrawing
   pairs of games.
3. **Settings with two directions** (inner lists, looking around, throws, Protect,
   switches) are one switch with three levels: each direction with chance 0.2,
   never both.
4. **The first run only finds candidates.** Every player in it carries about seven
   odd settings, so it measures around a disturbed engine. The second run holds
   the survivors alone, each on with chance 0.5, all else at base. Only the second
   run's numbers are quoted, to anyone.
5. **Time.** A switch's gain is corrected for the time it takes before the rule
   reads it; a third fewer steps gives the exchange rate.
6. **Trial first.** The reader on made-up results, nothing planted and +1 planted:
   how often a false one goes on, and how often the true one. Then about 500 real
   games, looked at for faults and speed only.

Mine: there are two empty switches instead of one, and the run counts only if
neither is clear of zero at 99% in either half (at 95% a sound run would be thrown
away one time in five). And a new switch, from what the four engines have in
common: they play their likeliest move, so *answers their likeliest replies*
weighs our moves by what they are worth when the other side's shares are squared.

**Drawing** is read on both halves together if they agree within their noise. It is
the cost against our own kind of engine; what it gains against an exploiter is
the other half of the question and needs its own test.

**The bundle:** 4,400 games at one second, lower end above 50, otherwise a failed
lever. The manager puts it a little below my 12%: a true +1 passes about 3 times
in 10.

Tools: `lab/src/bin/many.rs` (not compiled yet), `lab/many.py`. Three made-up
runs each, for faults: about one false switch goes on in the first run, as
expected; the real trial of the reader comes when the machine is free.
*Beside the preview check so far:* the fetching (about 1% of a core) and, between
05:09 and 05:16 UTC, a few analysis scripts of 5 to 20 seconds each. They hit all
five ways alike, but it is more than "only the fetching"; from now on nothing else.

**About the public replays:** of 13,950 replays listed, 9,671 have a bot in them.
Whoever trains on public sets of these days trains mostly on our own mirror.

## Count (b): the data are here, nothing counted yet, 05:48 UTC

Fetched without a refusal in 5,297 requests: 3,979 replays of people against
people from Dec 23, 15:16 to Dec 27, 04:59 UTC (half of them before Dec 25,
06:26), 1,207 players; 39 dropped because the set, the winner or a name couldn't
be read. From people against our bots 1,000 matches, Dec 25 to 27, but only 16
players: its signs will say little. The older replays overlap by a day with the
sets on which 0.35 for a lost game was chosen (Dec 24). The count runs by itself
after check 2 step 2.

## Wide against narrow, played by Salamence: no difference at one second, 08:00 UTC

From Salamence's log (`salamence/docs/LOG.md` on `claude/determined-brown-qly6k4`, commit 79534031b, 07:25 UTC); read there, raw games not checked by us.

- **`c128` against `c64`, 1 s a move, given leads: 49.3 ± 2.2** (1,400 games). The wide network judges better, and its slower search uses that up.
- **v1.5 is frozen since 07:12 UTC:** v1.4 with `c64` in battle and `c128` at preview, nothing else changed. Its first test (1,800 pairs against v1.4 in the simulator) had no result in the log at 08:00.
- **For the half page:** the 13-hour match it names first (`c128` against `c64` at 2 s) has lost its purpose. A likely difference of a point or less would take about 17,500 games. The page's odds stay: they rested on the three narrow networks.
- **What could take its place on road 1:** v1.5 against v1.4 in real Showdown at 2 s, about 4,400 games to show 2 points, some 18 hours here. It would meet a possible final opponent early, and Salamence has a Showdown test of its own planned. Nothing of it is started; it is the manager's and the owner's to decide.
- **Already queued and useful to that road:** the switches run on `c64`; the preview check's way 2 against way 0 is v1.5's preview network against v1.4's.

Handoff files (`STATE.md`, `DECISIONS.md`) begun at the request of the session "Agent progress documentation system", which says the owner asked every project for them.

## Four decisions of the manager's after v1.5 was frozen, 08:02 UTC; no number of any of these tests has been seen

1. **The 13-hour match is struck** and the half page corrected in place. No match of v1.5 against v1.4 here either: Salamence has its own, and it would be a meeting of two possible final opponents. The question to the owner about road 1 is withdrawn.
2. **The switches run on `b64`, with `a64` as the control that must lose** (before: `c64` and `b64`). `c64` is v1.5's battle network since 07:12 UTC, and v1.5 becomes an opponent if it passes its test. 25 settings chosen by who beats it would be tuning against it. The second run and the bundle match are on `b64` too.
   - *Limit:* `b64` is `c64`'s parent, a near relative of a possible opponent and not a stranger. And what helps on `b64` still has to be shown on the network we would play with.
   - *The control is weaker now.* `a64` lost to `b64` by 1.4 ± 1.3 points, `b64` to `c64` by 1.8 ± 1.3. With ± 0.58 in the first half, the older control would have shown clearly below zero in 95 of 100 sound runs, this one in 87. Put to the manager; until there is an answer the rule stands as it was.
   - `many.rs` and `many.py` changed, neither compiled nor run yet on real games. The queue script that was waiting had started nothing; it was replaced by `lab/queue/after2.sh` at 08:01 UTC.
3. **The preview check**, by its own rule of 00:29 UTC for the case that v1.5 brings a preview network, which it now does:
   - **way 3 against way 2 decides about averaging** (on `c128`);
   - way 1 against way 0 is only described;
   - way 2 against way 0 is Salamence's gain and no lever of ours, whatever it shows;
   - way 4 against way 0 keeps its rule, but a pass has to repeat on top of `c128`.
   - Command: `cd candidate/lab; python3 leads.py l25.txt 12 4 3-2,4-0,1-0,2-0`.
4. This replaces the last line but two of the entry above ("the switches run on `c64`").

## The controls of the switches' run, final rule, 08:03 UTC; before the trial, nothing seen

The manager accepts the change and gets the same 13 and 5 in 100. Its price: a tool that sees nothing now gets through about 5 times in 100 instead of 2.5.

1. **The run counts** if in the first half (100 steps) `a64` or "a third fewer steps" is clearly below zero (95%), and neither is clearly above zero in *either* half. The two empty switches stay as they were (99%, either half).
2. **The exchange rate for time** comes from "a third fewer steps" of the half it is applied to. If that control isn't clearly below zero in a half, the rate isn't known there: slower switches then pay the dear end of its interval, faster ones get no credit for their time.
3. **Both controls are reported** with their intervals, whichever one carried the run.

No other change after the trial, apart from faults. `lab/many.py` does all three now; so far only checked that it compiles, its trial on made-up runs comes when the machine is free.

## A new date and a new plan; faults found in the switches' tools before they ran, 08:42 UTC

**The owner, 08:03 to 08:05 UTC, in the manager's session** (read there): "keep cooking. even if it can't meet our benchmarks, i want this bot to come out and be better than salamence. even if it requires iteration", "swarm it if necessary", "only change the aim if you think it will result in a better bot. i want the best by the second week of january". The manager's reading: the aim and the six bars stay, helper sessions are allowed where needed, no money, ladder play, pull request, merge or name. Two failed levers no longer stop the work; they still count as failed.

**The plan:** [`SWARM.md`](SWARM.md), a proposal. No helper starts before the manager has approved it. Salamence's session agrees that we train on from `c64` and `c128`.

**Two fresh readers went over the switches' tools; five more agents were cut off by the usage limit at about 08:10** (reading `people.rs`, `people.py`, `leads.py`, the compile check, and the second look at these findings). So the faults below were checked by me, not by a second reader. Corrected before anything was built or run:
1. **The second run could not have been corrected for time:** "a third fewer steps" was never in it. It is now part of the second run's mask, and the reader says so when it is missing.
2. **Switch 14** (best win chance among moves with half the top share) still weighed each move by its own share, so it would have played almost like no switch at all. The share is out.
3. **The base was described wrongly.** It is the plain search that v1.2 and v1.3 share, *without* v1.3's model of ladder players. So "a quarter: they play like ladder players" isn't new against v1.3, and a gain there would be no discovery. Words corrected; the base stays.
4. **Intervals** now come from the spread of the redraws, the same way in the trial and the real reading. With percentiles of 60 redraws the trial would have thrown away too many sound runs.
5. A line cut off by a restart can no longer be read as a wild score; the two halves of the drawing switches are pooled and tested for agreement by the reader.

Tried on 400 made-up lines for faults only: under two seconds of one core beside the timed preview check, at 08:41.

## Two helpers: does training in eight parts work? Rule before any number, 08:45 UTC

Approved by the manager at 08:42 UTC; the owner's word for helper sessions is in the entry above. Tools: `lab/swarm/` (`test.sh` runs everything).

**What runs.** Both helpers make the same 350,000 games by `c64` (35 shards of 10,000, seeds 101 to 135; checksums must agree). The first 320,000 are for learning, less a twentieth held out by game; the last 30,000 only for measuring. Both start from `a64`, not `c64`: two steps back there is more to learn, so the share can be measured, and the weights move further, which is harder for averaging.
- *Together:* 12,000 steps in one place, four processes sharing each batch of 2,048, as Salamence trains.
- *Apart:* eight parts with 40,000 games each and 1,500 steps each at the same batch size, so the same total work. After every 250 steps the eight changes are pushed to GitHub as 16-bit floats, fetched back and averaged, with the published outer step (Nesterov, 0.7 and 0.9); the last exchange is a plain average. **6 exchanges.** In the real run a generation of 2 million games has about 2,600 steps a part: about 10 exchanges, each part with six times the games. So the test is the harder case.
- Learning rate, loss and record settings are Salamence's; both ways use one program (`apart.py`).

**Rule.** Gain = the loss of `a64` on who won, less the new network's, on about 46,000 games neither has learned from. Share = gain apart / gain together, intervals from redrawn games.
- **Works:** share at least 75% and its lower end above 50%, and the match (16,000 games at 48 steps, apart against together, ± 0.65) isn't clearly below 50.
- **Doesn't work:** share under 50%.
- **Between:** one repair, an exchange every 100 steps, judged by the same rule. After that it is over.
- If training together shows no gain itself, the test says nothing, and that is what I report.

**Also measured on both:** free disk, games a second, restarts, and what an hour of a helper session uses.
**I expect** a share of 85 to 100% and a match near 49.7; 8 in 10 that it works. Not tested: the wide network in parts, and machines that come late.

*From the manager as well:* the second run of the switches also carries both empty switches (99% rule). `many.py` prints them into the mask now.

*Pools:* Salamence's three team pools hold none of the 381 locked or development sixes of Salamence and Metagross (checked by six species; 63 of Metagross's 125 locked sixes share five or more with some pool team).

## Count (b): a fresh reader found no fault in the numbers and two that could have stopped it, 08:47 UTC, nothing counted yet

Fixed: (1) colours of Florges, Furfrou and Alcremie that our dex doesn't list now count as the base species; (2) games with a team that isn't six are left out and counted. The reader checked everything else against the rule: sets, seats, winners, bots, places, v1.4's forecast and its correction, E, G, the redraws. Two things to know when reading: `people.py` prints the numbers and I apply the rule by hand; and G reaches +1.0 only if 44.1% (first judge) or 47.0% (second) keep their plan, so G and not the 32% is the hard mark.

## Preview check: averaging DROPPED, preview without the ladder model NOT SHOWN (finished 09:08, read 09:08 UTC, Dec 27)

600 pairings, 1,390 plans, 24 games each, one look. Raw file and output: `results/phase1/preview/`.

| | Other plan in | Points a game | v1.4's games / Metagross's | By the rule |
|---|---|---|---|---|
| **Way 3 against 2:** averaging on top of `c128` | 48% | **-0.40 ± 0.92** | +0.26 / -1.06 | upper end +0.52, under 1.0: **dropped** |
| **Way 4 against 0:** no ladder model | 46% | **+0.56 ± 1.09** | +0.37 / +0.74 | **not shown**: back of the queue |
| Way 1 against 0: averaging on r8 | 49% | +0.46 ± 0.97 | +0.15 / +0.76 | only described |
| Way 2 against 0: `c128` against r8 | 55% | +1.07 ± 1.04 | +0.65 / +1.49 | Salamence's gain |

- **Hooks:** the average likes its own plans 1.31 ± 0.19 points more than `c128` does, so it was at work.
- **Expected:** +0.5 to 1 for averaging, one chance in four. **Belief now:** averaging helped the openings' error, but not the plans chosen once the judge is a better one. It leaves the plan and the bundle.
- **Limits:** open sheets, games at 100 steps, one set of 100 teams.

## Two-helper test: the trial here passed, the helpers start, 09:16 UTC

`test.sh` ran from start to end on tiny numbers, both roles side by side against a local stand-in for GitHub: same games on both, training stopped by force and carried on gives the same network to the bit as training straight through. The trial's numbers mean nothing (12 games a shard). Four faults repaired on the way: scripts called without `bash`, a missing log folder, a number format the optimizer's file wouldn't load again, and folder names in the reference line. `reference.txt` was taken twice here and agrees. Hank, directly to this session (about 08:56 UTC): "keep cooking, start the two helpers when ready". The rule of 08:45 stands.


## Helper 1's machine had no AMX, replaced, 09:19 UTC
Expected: every cloud machine is like this one. Happened: the first helper 1 got a Xeon at 2.60 GHz without the matrix unit (AMX) and stopped at the first check, as written; nothing had run. Its session was closed and a new one started at 09:19 with the same job and branch; still two helpers. That one and helper 2 passed the processor check. So one machine in four (this one counted) couldn't be used; with eight helpers expect a few to be swapped, a minute each. Nothing in the rule changes.


## Fresh teams for the strength test and the final: a first count, 09:24 UTC
Tool: `candidate/lab/fresh.py ROOT CACHE 2026-12-24` (tournaments of 16 players or more on the public list; a team counts as new when its six Pokémon stand in none of 7,604 known sixes: every engine's lists and books, all locked and development sets, the training pools, the ladder's games up to today). Only counts are kept in the repository.
Dec 24 to the morning of Dec 27: 13 events, 664 full lists, **148 new sixes** (44, 19, 75, 10 a day). Most events up to Dec 25 were already used up by Salamence's last locked set.
What it means: about 85 came in the last day and a half, a weekend; weekdays give fewer. If a day brings 25 to 40, some 250 to 450 will be there by Jan 7, before Showdown rejects a few for typing errors. That should do for the final test (at least 100) **and** the strength test (about 150), and perhaps a second try. Not sure: new teams get rarer as the lists fill, and ladder play by our own engines uses sixes up. I count again on Dec 30 and Jan 3.
Caution: a new six is not a new idea. Most of its Pokémon and sets are known, only the six together isn't.


## Big run: the script is ready, draft of its numbers, 09:30 UTC. Not started; needs the two-helper result and the manager's word
**Both helpers passed the same-play check** (09:23 and 09:25): same tables, team pools, games and match as here. The two-helper test runs.

**Script:** `candidate/lab/big/run.sh K N W`, one command a machine, goes on after a stop. Tried here with two tiny machines (`big/dry.sh`): runs to the end, both end with the same three networks, also when one is killed in the middle; and a machine that comes 20 s late jumps to the newest common network and ends on the same one. Not tried: eight machines, the leader's machine dying for good (the others would wait; I'd start it again from its branch).
- One machine leads: the others send their change and take the network it publishes, so nobody can drift apart. After seven of eight are in, the last has 10 minutes (30 in the first exchange).

**Draft numbers** (the rule is final only when I say so here, before the first game):
| Step | A machine | In all | Expected time |
|---|---|---|---|
| each of 3 lots | 250,000 games | 2 million | 1 h 35 |
| narrow network after lot 1, 2, 3 | 3,000 / 4,000 / 6,000 steps, exchange every 250 | on all lots so far | 20 / 25 / 35 min |
| new network against the last player, after lots 1 and 2 | 1,000 quick games | 8,000 (± 0.9) | 3 min |
| wide network, from `c128`, on everything | 8,000 steps | | 65 min |
| first match at one second, both sizes against `c64` | 1,000 games each | 8,000 each (± 0.9) | 3 h |
About 10 hours together. After lots 1 and 2 the old player stays only if the new one is clearly worse. The first match only picks, or stops if both upper ends are under +0.5; the deciding one (16,000 games, new seeds) is started by hand after I have read and logged the first.


## FINAL_TEST.md, fourth version; two opponents were replaced today, 09:31 UTC
Still a proposal. New: Tyranitar v1.11 (its session: 55.5 ± 2.4 against v1.10, simulator) and Metagross v0.3 (v0.2 with a memory) are out since this morning and stand in the table; Salamence v1.5 follows if it passes. Bar 1 got harder without our doing anything; my 20% for it was given against v1.10 and v0.2 and is too high now: **15%**, 7% if Salamence gains another point by itself.
Said openly there: our networks start from `c64` and `c128`, which are the networks inside v1.5. The engine is never tuned against v1.5, the networks have practised against its judge. The owner has to know that before saying yes.


## Check 2, step 2: reading habits DROPPED (+0.92 ± 0.63 points), finished 09:35, read 09:36 UTC
All 216 runs finished; one look; raw files and `step2.out` in `results/phase1/habits/`. Command: `BIG=1 bash habits.sh base|read OUT cl`, then `python3 habits.py OUT`. 7,200 games an arm against the eight, 3,600 against the two controls; a second count with other code gives the same numbers.
- **Expected:** +1 to +2 points. **Happened: +0.92 ± 0.63** over the eight. Clear of zero, but under the 2 points of the rule. **Dropped.** No control loses (+1.9 ± 1.3 without a habit, +0.7 ± 1.3 with the change halfway).
- **It isn't reading habits.** The gain against the player *without* a habit is larger than against the eight (difference −1.0 ± 1.1). What the reader learns is mostly how this weak player plays in general. Only "never switches" stands out (+3.6 ± 1.9), the best of eight, so partly luck.
- After the change halfway it still gains (+2.1 ± 2.0), before it −0.8 ± 1.8: no sign that it falls into a trap, and no more than that.
- **What it means for bar 3:** the engine without a reader wins 95.0% against these players, so at most 5.0 points of room, and the final test needs a true gain of 5 to 6 to see one. The habit half of bar 3 can't be passed as written, by any bot. Put into FINAL_TEST.md as the owner's choice, with habits laid over a strong player instead. Changing the test to something that can be passed is not a reason to revive the reader; that would need its own cheap check against such players.
- It counts as a failed cheap check of the lever "read the opponent" (the third failure in a row with levers 1 and 2; the work goes on by the owner's word of 08:05).
- **Belief now:** bar 3 from 15% to 5% as written. Reading people is worth under a point against strangers; memory of returning opponents (Metagross v0.3 reports +7.1 ± 5.3 against one engine, +1.1 ± 5.5 against another) is the part of bar 3 with something in it.


## Count (b): FAILS by its rule, narrowly; people do repeat what won, more than v1.4 expects. Finished 09:37, read 09:38 UTC
One count, once. Totals in `results/phase1/people/people.out`; commands: `people_prep.py`, `people`, `people.py` as in STATE.md. People against people: 1,620 sets of Dec 23 15:16 to Dec 27 04:59 UTC, 1,165 players, 1,475 previews after a win with the whole plan known.

| Condition, after a win | Asked | Found | |
|---|---|---|---|
| E, points a preview | at least +1.0 | **+0.99 [+0.54, +1.45]**; every player the same +0.96 [+0.69, +1.23] | missed by a hair |
| G, first judge | at least +1.0 | +0.60 [+0.22, +1.00] | missed |
| G, second judge | at least +1.0 | +0.43 [+0.03, +0.81] | **upper end under +1.0: this is what makes it a fail, not "not shown"** |
| whole plan kept | lower end over 32% | 38.3% [32.3, 43.9] | met |
| above v1.4's corrected forecast (14%) | lower end over 0 | +24.2 points [18.1, 29.7] | met |

- **Expected:** kept 37 to 42% (right); v1.4 expecting 32 to 38% (**wrong: it expects 25%**); so E is about double what I thought. Odds given 15%.
- **By the rule: no new sets, nothing is built.** A point after a win is about 0.3 a game, in best of three only.
- **What is true all the same:** v1.4's memory underrates people who stick to a winning plan (38% real, 25% expected), not their leads (47.0% real, 46.5% expected); knowing "the same after a win" makes its forecast better on players it hadn't seen (+0.19 [+0.09, +0.28] in log chance). After a loss it is about right (15.5% real, 12.1% expected, +3.4 [−0.0, +7.8]). In game 3, somebody who won game 2 repeats that plan 40% [33, 48] of the time, v1.4 says 23%.
- The people who play our bots repeat more still (57% [46, 73] after a win, E +1.96), but that is 11 players, and G there passes; it changes no verdict, as the rule only asks for the same signs.
- Players differ by 23 points [18, 27] beyond chance in this: a lead for returning opponents, not for strangers.
- **Belief now:** worth one line in the memory's formula in best of three (a share for "exactly the same after a win", about 0.28), not a lever. It can't be shown in games: 0.3 points need far more games than we can play. I'd put it before the manager as an unproven small change for bars 3 and 5, or leave it.


## The manager's changes to the big run, bar 3 and the one line for best of three, 09:39 UTC
- **Big run: numbers accepted, with these changes.** (1) After training, narrow against wide head to head, 8,000 games at one second; the better estimate goes on. (My draft played both against `c64`, v1.5's own network, to pick one: that is choosing by who beats v1.5, which we said we wouldn't do.) (2) The winner against `c64`, 16,000 games at one second, new seeds, lower end above 50: the one deciding match. After its first 8,000 games it may stop for failure only (upper end under +0.5); no early pass. (3) If the new player is clearly worse after lot 1 or 2, the run stops there. The rest of the draft stands. Nothing starts before the manager has checked the two-helper result.
- **Habit reader:** the manager's own count agrees. Limit to add: one strength of the reader (0.5) and one engine. My "can't be passed by any bot" went too far: this reader has a lower end above 0 with 7,200 games an arm; what can't work is 800 games a side. Bar 3's choice for the owner now has two repairs.
- **"Exactly the same plan after a win", best of three:** on the list for the last build under three conditions, fixed today: public sets of people from after Dec 27 04:59 UTC, share fixed at 0.28, gain in log chance with the lower end above zero (about Jan 3, one look); the same moves with and without it in 200 single games; listed as "better forecast, not shown in games". If the first fails, it is gone. Salamence hears of it after our strength test.


## Switches: trial through, first run started, 09:41 UTC
**Trial** (faults and speed only; no value of a switch is read from it): 200 pairs at 100 steps in 85 s, 50 at 400 in 80 s, no broken line, the reader reads it, times move as they should (a third fewer steps −27% and −31%, inner lists of 8 +49%). Raw: `results/phase1/many/try*.txt`.
**The reader on 480 made-up runs of the real size:** interval ± 0.56 at 100 steps and ± 1.1 at 400; a switch worth +1 goes on in 92 to 98 of 100 runs; 0.45 to 0.82 false ones a run go on as well, so the second run is needed; the run counts in 80 to 98% (lost runs come from the controls, by luck).
**First run**, same rule as written, one look at the end of both halves: 34,000 pairs at 100 steps, seed 7011, then 8,500 at 400, seed 7012, about 4 hours each. Fixed numbers of pairs instead of a clock, so that a restart changes nothing. `queue/switches1.sh`. End expected about 17:45 UTC.
Expected: one or two switches go on, most of them false; the odds that the bundle ends as a kept lever: 1 in 5.


## Averaging can overshoot: one more training by the helpers, rule before any number, 09:48 UTC
**Two fresh readers went through the big-run scripts** and found about a dozen faults. The one that touches results: we carry 0.9 of each outer step into the next, as published, but the published runs were far longer than ours (6 exchanges in the test, 12 to 32 in the big run), while each machine's own steps shrink to 5%. Old large steps then push the common network past the target. My toy (`swarm/toy_momentum.py`, plain quadratic directions, our schedules): worst direction 59 / 60 / 40 / 31% too far at 6 / 12 / 24 / 32 exchanges, and 11 / 9 / 4 / 3% if the 0.9 fades to nothing. The manager's own toy agrees on that, and shows the other side: the carried steps are what makes up for each machine taking only an eighth of the steps. Share of the gain kept, all directions counting the same: fixed 85 / 90 / 96 / 98%, fading 83 / 84 / 86 / 86%. So nothing to prefer unseen.

**Rule (manager's decision; no number of the test seen):**
1. The two-helper test goes on with the fixed 0.9, same rule. The repair "exchange every 100 steps" is off; it wouldn't cure this.
2. Whatever it says, the helpers train apart once more on the same games: `swarm/fade.sh`, parts 0 to 3 on one machine, 4 to 7 on the other, 1,500 steps a part, exchange every 250, learning rates as before, only the outer momentum at exchange r = 0 to 4 is 0.9 × (1 − r/6): 0.9, 0.75, 0.6, 0.45, 0.3 (the first has nothing to carry); the sixth exchange a plain average, as before.
3. If the fixed one doesn't reach "works", fading is the one repair, by the same marks (share at least 75%, lower end above 50%; quick games against "together" not clearly below 50).
4. Which one the big run takes: the better loss on the measuring games if the paired difference is clear of zero (95%, redrawn games); if not, the fixed one. Quick games (8,000, fading against fixed) can only veto: if the chosen one is clearly worse there, stop and ask.
5. In the big run the held-out loss is taken after every exchange; three times worse in a row stops the training.
Expected: fixed keeps 60 to 95%, fading 75 to 95%, no clear difference (60%).


## Big-run scripts: repairs done, five breakdown trials through, 10:15 UTC
Two miniature machines side by side here, `big/dry.sh DIR READY CASE`. In the first three cases both machines end with the same three networks, and with the same ones as each other's case, so a stop leaves no trace in the result.

| Case | Outcome |
|---|---|
| a follower killed in training, started again | same networks |
| the leader killed in training, started again | same networks |
| a follower's folder lost in lot 2, a new machine takes over | same networks |
| a follower comes when the first training is nearly over | both end alike (other networks than above, as they should) |
| learning rate far too high | the training stops itself and says so |

**Repaired** (found by two readers unless marked): (1) waiting longer than 30 minutes for another machine killed the training; (2) an absent machine cost 10 minutes in every exchange, now only once; (3) six minutes of trouble at GitHub ended a run, now three hours; (4) lock files left by a hard stop blocked everything for good; (5) a new machine wiped its branch before reading it, now it takes back what is there; (6) nothing named the attempt, so files of an earlier one could pass for this one's; (7) a leader stopped between saving and publishing left the others waiting for ever; (8) one-second matches kept nothing until the end, now lots of 100 pairs; (9) a set-up stopped halfway could never be finished; (10) shards damaged by a hard stop counted as finished; (11) the held-out loss was never looked at, now after every exchange; (12) seeds of the deciding match could repeat earlier ones, now from 40,000 up. Found by the trials: (13) in the exchange without a leader (fading run) the faster machine replaced its file before the other had it, and the other waited for ever; (14) a restart right after a kill found the old lock.
**Not tried:** eight machines, real sizes, a hard power cut. One mistake of mine: five trials at once ran this machine out of memory; the switches' run lost time, no pairs.


## Big-run scripts: the manager read them, four changes, trials through, 10:29 UTC
The manager read all of `big/` and `swarm/` and found leader, followers, resuming, seeds and pick rule right (read, not run). Changed:
1. **Before the big run's first push**, the two-helper results are copied from the helpers' branches to `candidate/results/phase1/swarm/` (its pushes replace everything there). The big run waits for that.
2. **Stop rule of the training:** three times worse in a row only counts when all three lie in the second half of the schedule; before that it is logged. More than 0.01 above the start stops at any time.
3. **Traffic:** the leader keeps the momentum to itself and no longer sends its own change through GitHub. A leader that loses its folder goes on without the momentum. Size of the repository by GitHub's own count, before: 761 MB; to be read again after the run, and the manager is told before a second run of that size.
4. The text in `share.py` names the right repair.
Trials again, one at a time: learning rate far too high (stops), leader killed (same networks as before), leader's folder lost (both end alike), follower late (both end alike).
The switches' run shared the machine with trials during pairs 0 to 2,900 and 3,240 to 4,220. When it is read: do the time costs change without those pairs? The verdict stays with all of them.


## The owner's word on the six other helpers, 10:47 UTC
"keep cooking, start the other six when the test passes" (to the builder directly). So the six start as soon as the two-helper test passes by the rule written at 08:45 (share kept at least 75% with its lower end above 50%, quick games not clearly below 50), without waiting for a further yes. The one repair (fading momentum, same marks) counts as the test too. If neither passes, no more helpers.
What stays: never more than eight running, unusable machines swapped one after another, at most 14 opened. The six begin with their games of lot 1, which don't depend on how the training averages; helpers 1 and 2 first do the fading run and then join. The manager checks the raw files meanwhile, and can stop the run before the first training if the reading was wrong.


## Two-helper test: BETWEEN, not passed (share kept 61% [46, 75]), both machines done 12:05, read 12:06 UTC
One look. Raw files, networks, training logs and both checksum lists in `results/phase1/swarm/`; command `test.sh ROLE W MYBRANCH OTHERBRANCH`.
- **Same games:** all 35 shards of 10,000 identical on both machines.
- **Loss on 46,018 games no network learned from:** parent 0.38117, trained in one place 0.37832 (gain 0.00285 [0.00226, 0.00347]), in eight parts 0.37942 (gain 0.00175 [0.00114, 0.00236]). **Share kept 61% [46, 75].** Asked: at least 75% with the lower end above 50%. Below 50% would have been "doesn't work".
- **16,000 quick games, apart against together: 49.70 ± 0.64%** (both seeds 49.7). Not clearly below 50: that condition is met. In play the difference is at most a point.
- **Expected:** 85 to 100%, eight in ten that it works. After the reader's finding 60 to 95%. Happened: the bottom of that.
- **By the rule: the one repair**, fading momentum, same games, same marks. Both helpers were told at 12:07; about 45 minutes. **The six other helpers don't start yet.** If the repair misses the marks too, training apart is dropped in this form and no more helpers start for it.
- **Did the loss rise at first?** (manager's question) Not visible: the logs only hold the training loss of the last part, 0.3641 / 0.3629 / 0.3606 / 0.3593 / 0.3584 / 0.3576 over the six exchanges, falling throughout, without the parent's value on those games beside it.
- **Measured for a bigger run:** self-play 51 games a second a machine (350,000 in 1 h 55), 27 kB a game (9.5 GB), a training step 0.153 s in one place with four processes on one batch (12,000 in 30 min 31 s; planned: 0.25), 0.118 s when each process trains its own part (12,000 in 23 min 39 s), an exchange 4 s. No restart. Usage: read below when known.
Belief now: the repair passes 45%.

**Written before the repair's number is known, for the manager:** the test holds the total number of steps equal (8 × 1,500 against 12,000). On eight real machines steps are cheap: 1,500 of them take four minutes, while making the games takes an hour and a half. What the big run needs is that eight machines with their own games and *as many steps as they like* do better than one. That is a different question from the one tested, and I raise it only now that the first answer is in, so it changes nothing in this rule. If the repair misses too, it would need its own rule and its own test: eight parts of 6,000 steps (about an hour and a half on two machines), against the same `together`, and against a network trained in one place on one eighth of the games, which is what a machine has without any exchange.


## The separate test of training apart: the manager's rule, 12:10 UTC, before the repair's number is known
Allowed once, and only if the repair misses its marks. The manager's text, word for word:

> 1. ONE variant: eight parts, 6,000 steps each, an exchange every 250 (24 exchanges), start a64, shards 101-132. Momentum: fading if the repair shows it clearly better on loss, else fixed 0.9. Nothing else changed, no second setting tried.
> 2. Comparison "alone": one part's shards only (101, 109, 117, 125), no exchange, once with 1,500 and once with 6,000 steps. The better of the two on loss is "alone". `together` stays as it is.
> 3. Verdict on NEW held-out games only: 60,000 by c64, new shards and seeds, learned from by nobody (helper 1 makes them, about 20 minutes). The old held-out games have been looked at twice; report them, don't judge by them.
> 4. PASSES only if all three hold: (a) share of together's gain at least 75%, lower end above 50%; (b) loss lower than "alone", paired interval clear of zero; (c) 32,000 quick games against "alone", new seeds, half on each helper: lower end above 50. (c) is the question that matters: are eight machines better than one in play?
> 5. Any miss: training apart is dropped for good, no fourth try, and you send me the plan without it.
> 6. If it passes, the big run uses at least these steps a machine and exchanges a lot, not the 3,000/4,000/6,000 now in run.sh. Recount hours and pushes first and send me both.

**Its reason:** the change per exchange was small (2 to 2.6, against 19 for the first 3,000 steps in one place), which fits "too few steps", and steps are cheap. But it is a third try on the same games, so the marks get harder.
**Details fixed now by the builder, no number seen:** new held-out shards 141 to 146, 10,000 games each, shard number = seed. "Alone" is chosen between its two lengths on the OLD held-out games, so that the new ones choose nothing; if that goes against rule 2's "better on loss", which doesn't name the games, the manager can say so before the run. Quick games on seeds 7301 (helper 1) and 7302 (helper 2), 8,000 pairs each, summed over pairs.
**The six other helpers:** the owner's word covers the two-helper test and its repair. If only this separate test passes, they wait for the owner's own yes; the manager is asking.

## For the fault check before the freeze, 12:10 UTC
Salamence's log (11:45) reports an illegal answer of v1.5 in its Showdown match: turn 9, "move 4, move 4", both teams with Encore, cause unknown, the code that lists the moves is v1.4's. We build on that code and bar 6 allows no faults: ask Salamence's session for the cause when it has one, and put that position into our own fault check. Until then an open fault of our base too.


## The separate test's script tried in miniature; and games packed small, 12:15 UTC
**`swarm/third.sh ROLE W MYBRANCH OTHERBRANCH FADE`, `third.py`, `dry3.sh`:** two machines side by side here, one killed in training and started again: both ran to the end with the same network, all files on the branch. The numbers of so small a trial mean nothing.

**A way to bring the games together instead of the weights.** Measured on 840 games of the trial: a game takes 28 kB as we store it and **2.0 kB after `xz`** (about 1.6 kB if each field is packed by itself; 3.2 positions with moves, 7.6 with only the winner). 10,000 games are 20 MB, under GitHub's limit of 100 MB a file. Training then happens in one place, which is known to work, and 12,000 steps take half an hour there. Price: 2 million games are 3 to 4 GB of traffic, and the repository (761 MB) would keep them until GitHub clears up; with one position with moves and two others a game, about 0.6 kB, 1.2 GB. I passed over this before: I had counted 27 kB a game.
It doesn't change any rule above. It is the fallback if training apart is dropped.
**What neither way answers:** whether eight times the games make a stronger player at all. Proposed to the manager: `together` (320,000 games) against `alone` (40,000 games) in quick games, whatever the repair says.


## Do eight times the games make a stronger player? Rule, 12:18 UTC, before the repair's number and before any of this has run
Agreed with the manager (12:20), right after the repair is read, whatever it says. `swarm/worth.sh ROLE W MYBRANCH OTHERBRANCH`: `together` (a64 trained on 320,000 games in one place) against `alone` (a64 on one part's 40,000 games, 1,500 or 6,000 steps, the better on the old held-out games), 32,000 quick games, seeds 7401 and 7402, one interval over all.
- Upper end below +0.5 points: more games of this kind don't pay. No big training; a changed plan goes to the manager first.
- Lower end above 50: on as planned.
- In between: on only if the point value is at least +0.5; below that games go on being made, but a cheaper plan goes to the manager before the first big training.
- **It flatters the big run:** here a64 learns from the games of the stronger c64; there c64 learns from its own. A pass says more games can help, not that they will help c64. The first lot's match against its parent answers that.
Expected: together ahead by 1 to 2 points; 65% that the lower end is above 50.

**What follows the repair (manager):** passes: the six start at once, this test runs beside, packed games stay in the drawer. Misses: this test first; then *not* the separate test by itself, but both roads side by side (hours, GB pushed, what is unproven) to the manager, who picks one. The separate test stays allowed once with its rule unchanged. Nothing of the size of packed games goes into the repository before Hank says yes.
**Rule for the thin version of packed games** (one position with moves and two others a game), before anything runs: same 320,000 games, same 12,000 steps, start a64, keeps at least 75% of together's gain with the lower end above 50%, on held-out games it didn't learn from.


## Packing games: it gives the same records back, 12:19 UTC
`swarm/pack.py`. On 1,128 games: 31.7 MB become 1.91 MB, **1.7 kB a game**, and unpack byte for byte the same (5 s to pack on four busy cores, 0.3 s to unpack). The thin version (one position with moves, two others a game): **0.6 kB a game**. So 2 million games are 3.4 GB whole and 1.2 GB thin. A full shard is measured on helper 1 while it waits in `worth.sh`.
**Disk:** 2 million games unpacked are 54 GB whole, 17 GB thin (6,128 + 2 × 1,090 bytes a game); the helpers have about 47 GB free. Whole games would need a window that moves (unpack the next shard, delete the oldest); thin ones just fit.
**Without history:** files attached to a GitHub release (up to 2 GB each) don't enter git's history and can be deleted at once. Reading releases works from here and the upload address answers; not tried to upload, nothing sent. The repository is public, so the games would be too while they are there; they hold no names. Hank's decision.
Trial of `worth.sh` and again of `third.sh` in miniature: both through.


## The repair (fading momentum): MISSED, share kept 64% [53, 75]; read 12:37 UTC
One look. Command `fade.sh ROLE W MYBRANCH OTHERBRANCH`, end 12:32 and 12:35; raw files in `results/phase1/swarm/` (`share.fade.txt`, `match.7201.txt`, `match.7202.txt`, `fade.bin`, `train.fade.*.log`, `status.1.txt`, `status.2.txt`). Both machines ended with the same network.
- **Loss on the same 46,018 games:** parent 0.38117, one place 0.37832, parts with fixed momentum 0.37942, with fading 0.37935. **Share kept by fading 64% [53, 75]**; asked: at least 75% with the lower end above 50%. The lower end holds, the value doesn't.
- **Fading less fixed:** −0.00007 [−0.00025, +0.00012], not clear. By the rule the separate test, if it is ever run, uses fixed momentum.
- **Quick games, 8,000 each:** fading against one place **50.7 ± 0.9**, fading against fixed 50.3 ± 0.9. That condition is met. In play nobody has seen a loss from training apart (fixed against one place 49.7 ± 0.64 over 16,000). It doesn't rescue the test: both conditions were asked, and the share is missed.
- **Expected:** 45% that it passes. **Verdict: missed. The six other helpers don't start.**
- **Belief now:** what is lost isn't the way of averaging; it is likelier the number of steps (parts take an eighth each). In play the difference is under a point either way.
**Next, by the order agreed at 12:20:** `worth.sh` runs on both helpers since 12:36 (`together` against `alone`); then the manager picks a road from the table below.

## Two roads for several machines, side by side, 12:37 UTC (for the manager)
For one lot of 2 million games on eight machines; three lots planned. Making the games takes 82 minutes a lot on every road (51 a second a machine).

| | A: send weights | B1: send whole games | B2: send thin games |
|---|---|---|---|
| Sent a lot | 0.35 GB (both sizes, 24 exchanges) | 3.6 GB | 1.1 GB |
| Three lots | 1.0 GB | 10.9 GB | 3.3 GB |
| Training a lot | about 21 min narrow, about 40 min wide, all machines busy | 31 min narrow on one machine, about 70 min wide on another; six go on making games | the same |
| Packing | none | 35 s for 10,000 games: 15 min a machine a lot | not timed at full size, mostly reading: a few minutes |
| Disk on the training machine | 7 GB | 57 GB unpacked, 47 free: needs a moving window, not written | 16 GB, fits |
| Learning still unproven | **yes**: two misses (61%, 64%); needs the separate test, about 1 h 25 | **no**, it is ordinary training | **yes**: its rule stands, `thin.sh`, about 55 min |
| My odds that it passes | 35% | needs none | 60% |
| Also needs | Hank's yes for the six (a new test) | Hank's yes for the size, and for the six | the same |

Times for the wide network are estimates (its training step was not measured on these machines).
Measured on helper 1, one full shard: 285.0 MB (32,867 positions with moves, 76,694 others) become 18.17 MB, **1,817 bytes a game**, 35 s to pack, 2.5 s to unpack, byte for byte the same; thin 5.42 MB, **542 bytes a game**.
**Without history:** as files attached to a GitHub release: outside git, up to 2 GB each, deleted at once when the lot is trained; then at most one lot is there at a time. Not tried to upload.
**My advice:** B. It takes the one step that failed twice out of the plan. B2 if it passes its rule, else B1 with the window. A only if Hank doesn't want the games on GitHub.
**All roads wait for `worth.sh`:** if eight times the games don't make a stronger player, none of them pays.


## What two machines reach and what eight reach, 12:42 UTC (asked by the manager; nothing of it has started)
**Road picked by the manager (12:45):** games are brought together (B); training apart is parked, its separate test isn't run unless Hank refuses games on GitHub. If `worth.sh` allows going on, helper 1 runs `thin.sh`, helper 2 makes games with `c64` at once. Thin passes: thin games are sent; misses: whole ones; no second recipe.

A machine makes 184,000 games an hour. From Dec 27, 14:00 to Jan 4, 12:00 are 190 hours. Deciding matches at one second cost about 13 machine-hours for 8,000 games; I count 64 for all of them.

| | Two machines | Eight (six from Dec 28, noon) |
|---|---|---|
| First 6 million games, with training | Dec 28, about noon | Dec 28, about 18:00 (they start later) |
| Kill point (16,000 games at 1 s) | 13 h more: Dec 29, early | 3 h more: Dec 28, late |
| Games by Jan 4 | about 45 million | about 230 million |
| What the first 6 million are worth at 1 s | +1.3 (0 to +3.5) | the same |
| What the rest is worth on top | +0.9 (0 to +2.5) | +1.4 (0 to +3.5) |
| Strength test (about 36 machine-hours), with this machine | 12 h | 4 h |
| Final test (240 to 330 machine-hours), with this machine | 3.5 to 4.6 days: done Jan 12 or 13 | 1.1 to 1.5 days |

The worth of the rest is a guess with little under it: about +0.3 points for each doubling after the first 6 million, because the narrow network is probably nearly full by then. **So six more machines are worth about half a point in training, and two days of reserve in January.** My advice: start with two, now; ask Hank for the six for the tests from Jan 5 on, and for training only if the kill point is passed and the gain hasn't flattened.

**Proposed change: small rounds instead of three lots of 2 million.** One round: 600,000 new games by the newest network (about 2 hours on two machines), 12,000 steps from it on the newest 1.2 million games, 2,000 quick games against its parent (only to catch one that got worse: then the parent plays on, two of these in a row and it stops). Ten rounds are the same 6 million games and end at the same kill point: 16,000 games at one second against `c64`, new seeds, lower end above 50.
- For it: it is the recipe that worked three times out of three (`a64`, `b64`, `c64`: 300,000 games a round, newest 600,000, 12,000 steps: +2.4, +1.4, +1.8 quick). A new player is what gained; ten new players instead of three. The training machine holds 1.2 million thin games (10 GB), nearly all in memory.
- Against it: nobody has compared the two at equal games; a network can drift round by round without a quick match of ± 1.9 seeing it. The kill point sees it.

**Sending through GitHub without a trace in git:** a **draft** release. Only people who can write to the repository see a draft; it makes no tag; its files can be deleted one by one. It must stay a draft: our desktop app looks for its updates in the newest published release. Fetching a release file works from here (tried with one of the app's own small files, reading only). Uploading not tried.
**Checked:** none of the 11,195 teams that play these games stands in any locked, development or held-out list of any project as of now (383 sixes on main, Metagross's and Salamence's branches). The records hold numbers only: species, moves, state, choices, results; no team names, no player names.
**Written and tried in miniature:** `lab/rounds/make.sh` makes games by the newest player until told to stop, packs them, compares them byte for byte after unpacking, deletes the raw files and sends nothing. A hard stop in packing was survived, with the same games by the same network afterwards. Packing at a quicker setting: about 2 kB a game, 3 s a 400 games (setting 6 for what is sent).


## Ten small rounds on two machines: the rule, 12:47 UTC, before round 1
Manager, 12:47: two machines, wait for nobody; ten rounds of 600,000 games. **None of it starts if `together` against `alone` says more games don't pay.** Fixed now, nothing of it changes on the way:
- **A round:** 60 new shards of 10,000 games by the newest player; 12,000 steps from that player, batch 2,048, learning rate 1e-3 falling to a twentieth within the round (cosine, 200 steps of warming up), on the newest 120 shards (1.2 million games; fewer in round 1); one twentieth of the games never trained on. The first player is `c64`. Thin or whole games as `thin.sh` decides.
- **Thrown out** only if the upper end of its 2,000 quick games against its parent is below 50; then the parent plays on; twice in a row ends the run. 2,000 games see about ± 1.8: this catches a breakdown, not a small loss, **and none of these numbers is evidence of a gain.**
- **One look for drift after round 5:** 8,000 quick games of the player against `c64`, new seed. Upper end below 50.5: the run stops and the manager is asked. It never counts as a success and changes no setting.
- **Kill point as before:** the network still playing after round 10, not the best of ten, 16,000 games at one second against `c64`, new seeds, lower end above 50.
- **The wide network, for preview only:** once, after round 10, from `c128`, 12,000 steps, on the newest 1.2 million games, on the machine that trains, while the other plays the deciding match. It gets its own preview check with its own rule. It isn't played in battle; that earlier comparison (narrow against wide, 8,000 games) is dropped.
- **Seeds:** games 1001 up (training machine) and 5001 up (the other); round matches 50001 to 50010, the look 50100, the deciding match from 40000.
**Nothing is uploaded before Hank's yes**, not even a trial file. First upload then: one small file up, down, compared, deleted.
Expected at the kill point: +1.3 (0 to +3.5), 50% that the lower end is above 50, given that `together` beats `alone`.

**Written:** `lab/rounds/store.py` (draft release, or a folder for trials; refuses a release that isn't a draft; half uploads are deleted and sent again; every file is checked against the checksum in its name), `send.sh`, `round.sh`, `dry.sh`. Tried in miniature: two machines, two rounds, the training machine killed in its first training, went on where it stopped, no shard lost or counted twice; the store against a stand-in for GitHub that breaks 30% of uploads and damages 10% of downloads: 25 of 25 files whole.

**From Salamence (12:40), for our build:** v1.5 won 733 of 1,200 (61.1% [58.5, 63.7]) but is not passed, because of the illegal answer; Hank decides about the ladder. Cause still unknown. A second fault in the code we share: in `go` of `salamence/src/main.rs` the check against Showdown's list of moves is dropped when only the right-hand slot is replaced; harmless where seen, fixed in its commit a95bbd37d. We take the fix into our build.


## Eight times the games make a stronger player: PASSES, 51.5 ± 0.45 over 32,000 quick games; read 13:38 UTC
Command `swarm/worth.sh ROLE W MYBRANCH OTHERBRANCH`, both machines done 13:35. Raw: `results/phase1/swarm/match.7401.txt`, `match.7402.txt`, `alone.txt`, `alone.bin`, `train.alone.log`, `pack.txt`.
- **`together` (320,000 games) against `alone` (40,000 games): 51.5 ± 0.6 on each machine, together 51.5 [51.0, 52.0].** Asked for "on as planned": lower end above 50. **Verdict: on.**
- **Expected:** 1 to 2 points, 65%. Happened: +1.5.
- **Breach of "one look", small:** I saw helper 1's half (51.5 ± 0.6) seven minutes before the other was finished. Nothing depended on it; no game was added or dropped.
- **What takes the shine off:** (1) the comparison network is poor. Trained on 40,000 games it judges the old held-out games *worse* than the network it started from (0.3831 after 1,500 steps, 0.3904 after 6,000, parent 0.3812): it learned its few games by heart. So part of the 1.5 points is what too few games spoil, not what more games add. `together` against its own parent was not measured. (2) As written before: a64 learns here from a stronger player's games; `c64` will learn from its own. The kill point answers both.
- **Learned for the rounds:** too many passes over too few games do harm. In the thin test every kept position is seen about 25 times, the winner of a game as often as in `together`. In the rounds it is 7 times a round.
- **Belief now:** kill point passed 50%, unchanged.
**Started:** helper 1 `thin.sh` (13:37, about an hour). Helper 2 makes games with `c64`, shards from 5001, by `rounds/make.sh`; nothing is sent before Hank's yes.


## One check before round 1: `together` against its own parent; the manager's rule, 13:40 UTC, before it runs
`alone` judges worse than the network it started from, so a player that learned nothing might also beat it by 1.5. On helper 2, its games paused: `swarm/duel.sh W MYBRANCH together a64 8000 7501`, 16,000 quick games.
- Lower end above 50: round 1 starts as planned.
- Upper end below +0.5: 320,000 games of a stronger teacher gave nothing measurable; round 1 does **not** start, the manager is asked.
- In between: round 1 starts, the kill point decides.
It doesn't undo the pass. Expected: +1.5 (Salamence's `b64` beat `a64` by 1.4 after 600,000 games); 80% that the lower end is above 50.

**If Hank's yes takes longer** (manager): helper 1 starts alone after the thin test and this check, at half speed; round 1 waits for helper 2's games only until 14:45 and has 600,000 games either way. Helper 2 makes at most 600,000 games with `c64` and joins at the start of a round, never inside one. Games by a player more than two rounds back don't enter the window.
**How I built that, a little stricter:** a round only counts games of the newest player, plus at most 8 shards of the one before that were on their way. `c64` games that come after round 1 has started its count are thrown away: in round 2 they would either fill the round with old games or push equally old ones out of the window.


## The illegal answer of v1.5: cause found by Salamence's session, 14:05 UTC (not Encore)
Illusion. Our own Zoroark-Hisui, disguised as our Regidrago, stood beside the real Regidrago with Choice Specs. The shared `engine/harness/tracker.js` follows Pokémon by name and noted the disguised one's Protect as the real one's lock. Showdown offered only move 2, the engine only move 4, nothing fitted, and it answered from its own list. v1.4, our base, does it too on that position (3 of 3).
- Position: `salamence/match/cases/illusion_lock.json`; repair: commit e8ad27070 (`fitting`, `relock` in `salamence/src/main.rs`: if none of our choices fits the request, remembered locks are dropped and set from the request); legal 6 of 6 there. The tracker's mix-up itself stays. By Salamence's account, not checked by us yet.
- **For our build:** take e8ad27070 and a95bbd37d; our fault check gets this position **and** games by a team with a Zoroark of its own, beside a real copy of what it is disguised as with a choice item. Only such teams are affected.


## `together` against its own parent: 51.3 ± 0.6, round 1 may start; read 14:18 UTC
`swarm/duel.sh W MYBRANCH together a64 8000 7501`, 16,000 quick games, raw `results/phase1/swarm/match.7501.txt`. 51.3 [50.7, 51.9]; asked: lower end above 50. **Verdict: round 1 starts as planned** once the thin test has said which games it uses.
Expected +1.5, happened +1.3. So 320,000 games of a stronger player are worth about 1.3 quick points to `a64`, and `alone` was about as strong as `a64` itself (51.5 against it), not much weaker: 40,000 games gave nothing.
**Still open:** whether `c64` gains from its own games. Salamence's steps with 300,000 games by the learner itself gave +2.4, +1.4 and +1.8 quick; at one second and on top of `c64` nobody knows. Kill point 50%, unchanged.


## Thin games: MISSED outright, share kept −4% [−29, 15]; read 14:48 UTC
`swarm/thin.sh W MYBRANCH` on helper 1, 13:38 to 14:48. Raw: `results/phase1/swarm/share.thin.txt` (its word "apart" means the thin network), `train.thin.log`, `thin.bin`. 60,000 new games by `c64`, seen by nobody: loss of the parent 0.37765, `together` 0.37468 (gain 0.00297 [0.00248, 0.00348]), thin 0.37777 (gain −0.00011 [−0.00073, +0.00051]). Asked: at least 75%.
- **Verdict: dropped. Whole games are used** (road B1), no second recipe.
- **Expected:** 60% that it passes. Badly wrong. Same games and winners, a quarter of the positions, and nothing is left of the gain: with 25 passes over each position it learned them by heart. I had seen the warning an hour before (`alone` after 6,000 steps) and left my 60% standing.
- `together`'s own gain holds on games nobody had looked at (0.00297 against 0.00285 before).
- **What it says about the rounds:** positions per game are worth having, and passes are the danger. In the rounds a position is seen about twice a round and about four times in all.
**Changed in `round.sh`:** shards wait packed (2.1 kB a game) and are unpacked only while training (120 whole ones: 34 GB; peak with the packed ones about 40 GB). **To send:** about 30 shards of 21 MB a round from helper 2, 0.6 GB a round, 6 GB over ten rounds, each deleted once it has arrived.

## The final test, fifth version; the other engines have moved

16:11 UTC. `FINAL_TEST.md` brought up to date, no bar changed.
- **Newest engines now:** Dragonite v1.12 `c4dcef45` (listed, not on the ladder yet), Tyranitar v1.12 `fb5280ef` (v1.11's settings between engines), Salamence v1.4 (v1.5 did not pass), Metagross v0.3.
- **Tyranitar has caught up:** Versus has v1.11 at 49.6 against Salamence v1.4 with open sheets and 46.1 with closed ones, 4.5 ± 2.8 and 6.1 ± 2.3 better than v1.10 (their games, not recounted by me).
- **Dragonite v1.13 is planned with Salamence v1.4's moves.** Then four of bar 1's eight matches would be against Salamence's play.
- **Days:** 3.5 to 4.6 on the three machines we have. Frozen on Jan 8 it ends on Jan 12 or 13, the ladder part around or after the 14th.
- **Fault found before it could bite:** from here GitHub only answers to the repository's old name. A store line with the new name would have been refused; the scripts take the name from that line, so nothing in them changes.
- **Round 1:** 12 files of 60 at 15:43, about 17 minutes for four; the games are ready about 19:10, not 18:30 as I had written.

## Salamence runs a small round of its own

17:23 UTC. Told to me at 17:22, before it started. Its other ideas for v1.6 failed (`d64` 50.5 ± 1.3; two new preview networks 46.9 ± 1.4 and 46.9 ± 1.5 against v1.5's preview; its numbers, not recounted by me). It now plays 300,000 games with `c64` on its own machine and trains `c64` and `c128` on. We had agreed that self-play stays with us; I don't object, the manager knows.
- **What changes for us:** v1.6 may be about a point better than v1.5, and the strength test has to beat the newest one. My odds of showing that by Jan 8 go from 50% to **40%**.
- **What doesn't:** the kill point stays against `c64`. None of its new networks goes into our ten rounds while they run.

## Correction: Salamence's own list was not used up

17:25 UTC. Salamence corrected itself at 17:25, unasked. Of its three items for v1.6 one failed (the preview network), one was tried only one way (a cheaper wide network; 8-bit weights and the wide network at the root only are untried), one has not started (late rounds against Tyranitar). So the condition for a round of its own was not met, and "its other ideas for v1.6 failed" in the entry above is wrong. I would let the round finish, because it costs us nothing; the manager was part of the agreement and decides. Nothing of the round goes into v1.6 before that.

## Salamence's round: the manager's word

17:26 UTC. The manager lets it finish; it may go into v1.6 if it passes Salamence's own rules; a second round only after telling both of us first. Our strength test is against the newest Salamence that passed its tests, v1.6 included. Kill point unchanged.

## All switches, first run: it counts, four go on

17:49 UTC. Complete at 17:43 (34,000 pairs at 100 steps, 8,500 at 400, none missing or double), read once by `many.py`. **These are leads. No number of this run is quoted as a gain.** Raw: `results/phase1/switches/` (`first.txt`, both runs packed).
- **Controls hold.** A third fewer steps loses in both halves (-1.04 [-1.52, -0.57], -1.15 [-2.13, -0.17]); both empty switches are level. The older network `a64` comes out below zero but not clearly (-0.47 [-0.94, +0.00], -0.72 [-1.64, +0.20]), so the run rests on the steps control alone.
- **Going on by the rule** (corrected for time, 100 / 400 steps): new throws twice as fast (+1.36, +1.11), two throws of every cell first (+0.59, +1.30), cheap extra throws (+1.34, +1.00), best win chance among moves with half the top share (+0.69, +0.92).
- **Expected** one to three, with 0.45 to 0.82 false ones a run. So one of the four may well be luck.
- **Three of the four are one idea:** try more throws of the dice for each pair of moves. They overlap (faster throws with cheap throws -2.3 ± 1.2 on top of each other at 100 steps), so the gains don't add up. Found with separate arithmetic (`lab/bundle.py`), which gives the same four.
- **Not going on, one worth naming:** "answers their likeliest replies" was level at 100 steps (-0.31 ± 0.5) and clearly above zero at 400 (+1.55 ± 1.02). The only switch that grew with depth. Best of 27 looks, so it needs new games before I believe it.
- **Drawing instead of the likeliest move** costs nothing that can be seen in any of the four kinds of turn: turn 1 +0.07 ± 0.45, likeliest is a Protect +0.19 ± 0.44, likeliest under half -0.30 ± 0.40, second has four fifths -0.06 ± 0.47 (both halves together). All four are leads for bar 2 by the rule (cost under 0.5, upper end of the cost under 1.5). Next step there as written: the exploiter with a copy.
- **What speaks against the four:** quick-search gains have faded at depth twice here (Metagross's `lean`, lever 1), and Tyranitar tried what reads like cheap extra throws at 2 s a move: 48.2 ± 4.0 and 51.0 ± 4.0.

## Proposed rule: the second run at full time instead of 400 steps

17:49 UTC, before any game of it. Sent to the manager; starts when it agrees. The rule so far: second run at 400 steps on our own new network, then the bundle at one second. This machine is idle until round 10 is done (Dec 29), and fading at depth is the main doubt, so:
1. **Full-time run now, on `b64` as in the first run:** 10,000 pairs at one second a move for both sides (20,000 games, about 29 hours, ± 0.82 a switch), seed 7013, `ONLY=50204580`: the four, "answers their likeliest replies" (21) and both empty switches, each on with chance one half. Equal clocks, so no correction for time and no steps control.
2. **Counts if** neither empty switch is clear of zero at 99%. One look, at the end. There is no control that must lose; the interval says what the run can see.
3. **Goes on:** any of the four with its lower end above zero at 95%; switch 21 only at 99%, because it did not pass the first run's rule. Nothing goes on: the lever is closed and written down as failed.
4. **Which set:** of those that go on, the set `bundle.py` puts highest on this run.
5. **Then one match of that set** on our own new network after round 10: 4,400 games at one second, new seed, lower end above 50, else failed. Only that match's number is quoted. It replaces the 400-step second run.
**Expected:** each worth half or less of what it was at 400 steps. Odds: 50% that something goes on, 25% that the match passes. **Still in force:** nothing else computes here beside it; no Salamence v1.4 or v1.5 network is in it.

## The first run read by the manager as well

17:58 UTC. The manager recomputed it from both raw files with a regression of its own: no pair missing or double, all estimates and time costs the same, controls hold. Without the pairs that shared the machine (0-2,900, 3,240-4,220) the time costs stay the same to the percent; **"new throws twice as fast" at 400 steps drops from +1.18 to +0.34 ± 1.58**.

## The full-time run: the manager's design, word for word

17:58 UTC, before its first game. It replaces my proposal above; I found no mistake in it.

> NOT AS A RUN OF SINGLE SWITCHES. At ± 0.82 a switch, with each worth perhaps 0.5 at one second, every one of them has only about a 1 in 4 chance of showing, so you'd most likely close a lever that works. A set played whole against nothing has the same ± 0.82 from half the pairs, but carries the whole gain. So the same 10,000 pairs, b64, one second, equal clocks, seed 7013, in two arms, alternating pair by pair so both see the same machine:
> - ARM 1, 5,000 pairs: {two throws first, cheap throws, best win chance} against none. Passes with its 95% lower end above zero. Why this set: it is the best of the four's sets at 100 steps (+4.1 ± 1.3), second at 400 (+3.7 ± 2.4), and it leaves out fast new throws, which works against cheap throws in both halves (-2.3 ± 1.2, -2.6 ± 2.4). No other set gets a try, whatever happens.
> - ARM 2, 5,000 pairs: the same set plus "answers their likeliest replies" against the same set without it. Passes only at 99%, because it missed the first run's rule. Why here: it is the only one that grew with depth, and it seems to help best win chance (+1.4 ± 1.0, +1.5 ± 2.1).
>
> One look, when both are complete. Arm 1 misses: the lever is closed as failed, whatever arm 2 says. Arm 1 passes and arm 2 doesn't: the set of three goes on.
>
> THE LAST MATCH, on our own network after round 10: 8,000 games at one second instead of 4,400 (± 0.9 instead of ± 1.25), new seed, lower end above 50. Only that number is ever quoted. If round 10's network misses its kill point, ask me first which network it is played on.
>
> Add one thing to the run: a check in the first 200 pairs that both sides really use the same time a move and that no side overruns, without looking at the score.
>
> The four kinds of drawing stay leads for bar 2, with the exploiter as the next step; that waits until this machine is free.

**Built:** `ARMS=` and a list of overrunning choices in `lab/src/bin/many.rs`; without `ARMS` it plays the same 200 pairs move for move as before, and arm 1 the same as `ON=00004500`. Script `lab/queue/switches2.sh`, reader `lab/full.py` (refuses an incomplete run; tried on made-up runs).
**Expected:** arm 1 about +0.8, half chance to pass; arm 2 one in five; the last match 30% in all.

## The exploiter against drawing: proposal and rule, before any game

18:24 UTC. Helper 2 finished shards 5001 to 5060 at 18:21 and has nothing to do until games may be sent. The first run says that none of the four kinds of drawing costs visible strength; whether they protect is the other half of the question (bar 2). Only text files leave the helper. It stops within a pair, and picks up there later, if the owner allows the sending.
- **Victim:** `b64` at 100 steps, the likeliest move, with each of the four kinds of drawing on or off by chance one half, for the pair. The same kinds and depth as the first run, where the cost was measured.
- **Exploiter:** an exact copy, switches and all but not its dice. Each turn it asks the copy six times, searches itself for 400 steps, and plays what does best against those answers. How much it trusts them (0.5, 0.75, 1) is drawn for the pair too. Random fours, open sheets, development teams.
- **Run:** 10,000 pairs, seed 7601, about 8 hours on helper 2 (a guess; the 40-pair trial says). One regression reads all, about ± 1.35 for each kind. One look, at the end (`lab/exploiter.py`; tried on made-up runs).
- **Counts** if the exploiter with its best trust scores 55 or more against no drawing. Otherwise it is too weak to say anything.
- **Goes on:** a kind of drawing that lowers the exploiter's score by a point or more with the interval clear of zero.
- **Next, for those that go on together:** the same at 400 steps with a new seed. It is a lead for bar 2 if the exploiter then stands at 53 or less.
- **Expected:** exploiter 57 to 60 without drawing; Protect and "likeliest under half" -2 each, the other two about -1. Odds: 80% that the run counts, 65% that something goes on, 25% that it ends as a lead.
- **What it can't say:** anything about closed sheets, two seconds a move, or an exploiter that learns. A search repeats itself more at full time, so a copy is then easier to read.
**Built, not yet compiled:** `COPY=` in `lab/src/bin/many.rs`, `lab/swarm/copy.sh`. The first build happens on helper 2, because nothing may compute beside the timed run here.

## The exploiter against drawing, with the manager's changes

18:28 UTC, before any game. The manager agreed to helper 2 for it (18:24) and asked for three changes. They replace the rule in the entry above.
1. **A control that doesn't listen.** The exploiter searches four times as long as its victim, which may win 55% without any copy. So trust 0 is a fourth level (asks as long, ignores the answers), each level a quarter of the pairs. **The run counts** if, against no drawing, the best trust above 0 beats trust 0 by at least 3 points with the interval clear of zero, and scores 55 or more.
2. **Drawing must lower what reading gains,** not the score in general. **It goes on** if the gain of reading (mean of the three trusts above 0, less trust 0) falls by a point or more, clear of zero, and the exploiter's highest score isn't higher than without drawing.
3. **All four kinds as one switch,** on or off. Decided by made-up runs, as the manager asked: one by one, a drop of 2 points in what reading gains would be seen in 30% of runs (± 2.7 at best). As one switch a drop of 4 is seen in about three of four.
- **Run:** 10,000 pairs, seed 7601, victim 100 steps, exploiter 400 steps and six questions a turn, helper 2. One look, at the end, by `lab/exploiter.py` (tried on three made-up runs: right verdict each time; about ± 3.1 on the change).
- **Second step, if it goes on:** victim 400 steps with drawing on, exploiter 1,600 steps and six questions, every trust level a quarter, 4,000 pairs, new seed 7602 (`DRAW=1 OWN=1600`). **A lead for bar 2** if the *highest* of the four levels is at 53 or less with its upper end below 55.
- **Odds now:** 75% that the run counts, 55% that drawing goes on, 20% that it ends as a lead.
- **Unchanged:** it says nothing about closed sheets, two seconds a move, or an exploiter that learns. The training goes first if the owner allows the sending.

## Two checks of running tests, no scores looked at

18:35 UTC.
- **Full-time run, first 200 pairs, time only:** numbers below from `full.py --time`.
  - arm 1: 102 pairs, seconds a choice 1.0055 with, 1.0058 without, difference -0.0003 +- 0.0001, slowest pair mean 1.008
  - arm 2: 100 pairs, seconds a choice 1.0054 with, 1.0055 without, difference -0.0000 +- 0.0001, slowest pair mean 1.008
  - choices over 1.15 s: 0 of 8520 {} longest 0
- **The exploiter's test on helper 2:** compiled at the first try, trial of 40 pairs in 120 s, full run since 18:32, done about 03:00. The copy agrees with itself on 42 to 73% of the turns without drawing and names the played move on about half: at 100 steps the victim already varies by the dice of its own search. That makes "the run counts" a little less likely (70%). The rule stays.

## Round 1 of ten: 49.8 ± 1.8 against its parent, goes on; training speed read

20:00 UTC. 600,000 games by `c64`, 12,000 steps from it, player `dcf6c8a2` (parent `46a47ab6`), 2,000 quick games, seed 50001. By the rule it plays on (only an upper end under 50 throws a round out). Raw: `train.r1.log`, `match.r1.txt`, `rounds.txt` on `claude/garchomp-helper-1`.
- **Never evidence of a gain, and it isn't one:** I had expected about +0.8 a round with quick thinking at the start; this says -0.2 ± 1.8. It fits a small gain or none. My odds for the kill point go from 50% to **45%**.
- **Speed:** 12,000 steps took 46 minutes, 0.23 s a step against 0.15 measured with everything in memory. 17 GB of games on a machine with 15 GB: the disk is felt but doesn't stop it. From round 2 it is 34 GB; I expect 60 to 70 minutes. **Nothing is changed before round 2.** If round 2 takes over 100 minutes, I say so before round 3.
- **Pace on helper 1 alone:** 5.1 hours for round 1, about 5.4 for each later one: round 10 ends about 21:00 UTC on Dec 29, not in the morning as I had written. With helper 2's games it would be about 3.3 hours a round and the end about 02:00 on Dec 29.
- **Then the kill point:** 16,000 games at a second a move are 23 hours on one machine, about 8 on three. So its result comes around noon on Dec 30.

## A reading of the loss after every round, for information only

20:01 UTC, written before any of it is measured. The manager checked round 1 in the raw files (49.8 ± 1.8, plays on) and asked for this. After each round, parent and new network are read on **(a)** the twentieth of the window's games that training holds back, by game, and **(b)** the next round's first four shards (40,000 games) before anything learns from them. Paired by game, interval from redrawn games. If (a) improves and (b) doesn't, the network learns its own window and not the game. It changes no setting, throws out no round, and is not a gain in strength.

The manager's sentence:
> If (b) shows no improvement for rounds 1 AND 2, tell me at once, with your reading, and I decide with you whether the other eight rounds are worth their hours.

## Loss reading of round 1: better on both, small

20:25 UTC, read at 20:24. For information only.

| Games nobody trained on | Games | Parent | New | Better by |
|---|---|---|---|---|
| (a) held back from the window (played by the parent) | 30,011 | 0.37897 | 0.37832 | 0.00065 [0.00021, 0.00108] |
| (b) next four shards (played by the new network) | 40,000 | 0.37302 | 0.37156 | 0.00147 [0.00111, 0.00179] |

- **The warning doesn't start:** (b) shows an improvement, so "no improvement for rounds 1 AND 2" can no longer happen.
- **It learns the game and not just its window:** new games gain more than the window's own held-back ones. (b) is the new network's home ground, so (a) is the stricter number.
- **How much that is in play:** the big step before (`a64` to `together`) was worth 0.0029 of loss and +1.3 ± 0.6 points quick. By that yardstick this round is worth +0.3 to +0.65 points quick, too little for its 2,000-game match (49.8 ± 1.8) to see. The yardstick is one pair of numbers and nothing more.
- **For ten rounds:** +2 to +4 quick if later rounds taught as much; they usually teach less, and about half was left at one second before. The kill point needs about +0.8 at one second. Odds from 45% to **47%**.
- It took 427 s beside the self-play.

## Two warnings for the later rounds

20:26 UTC, written before round 2's reading; both agreed with the manager. Neither changes a setting or throws out a round, and neither can count as a success.
1. **Flat:** two rounds in a row with neither (a) nor (b) clear of zero: we decide about the rest.
2. **Common ground, after round 5,** beside the look for drift, which keeps its own rule: the loss of the player after round 5 against `c64` **itself**, on the 40,000 games of round 6's first shards and on 30,000 held-back games `c64` played in round 1. If the improvement on the `c64` games is **below 0.0015** (about +0.7 quick by the one yardstick we have), I tell the manager before round 6 trains, and we weigh the last five rounds against other uses of the machines. A talk, not an automatic stop; self-play goes on meanwhile.
   The manager's reason: small steps on ever new own games can add up on paper without the player moving away from `c64` on common ground.
- **Reader:** `lab/rounds/ground.py`. Round 1's games leave the training window after round 3, but stay packed in `W/out`; the script checks that all 60 are there when it starts.


## The full-time run on five machines: split and rule, before any helper starts

23:44 UTC. The owner wrote "add some morehelpers." in the manager's session (23:41 UTC, read there by me too). The manager reads it as up to six, only as many as have work ready; storing game files in a draft release is still unanswered, so nothing is uploaded and the new machines can't feed the training yet. **Four start now** (six running in all). Two more only when they have work: the kill point at the latest.
- **What is shared:** the full-time run of the switches (seed 7013). Its 10,000 pairs, two arms, rule and single look stay as written. The dice of a pair come from its number, both sides of a pair play on the same machine with the same clock, and the arms alternate by pair, so every machine plays both equally.
- **Who plays what, fixed now:** this machine 0 to 3679 (it was at 1,899 at 23:43 and isn't touched); helper 3: 3680 to 5259; helper 4: 5260 to 6839; helper 5: 6840 to 8419; helper 6: 8420 to 9999. Branches `claude/garchomp-helper-3` to `-6`.
- **Who may join** (`lab/swarm/pairs.sh`, `speed.py`): a machine that plays the reference self-play with the same checksums, and pairs 1000 to 1199 of the first run at 400 steps as exactly the same games, at 0.126 to 0.208 s a choice. That is what this machine itself showed over that run (0.140 to 0.189 s in blocks of 500 pairs: its speed drifts by a third by itself) and a tenth more to each side. Otherwise it plays no pair of this run.
- **How it is put together** (`lab/swarm/join.py`): each pair is taken from the machine its range belongs to and from no other, also if this machine has played past 3679 before I stop it. Then `full.py` reads the 10,000 once. Nobody looks at a score before. If a helper drops out, what is missing of its range is played by whichever machine is free, with the same script.
- **Expected end:** about 05:15 UTC on Dec 28 instead of midnight on the 29th.
- **After it:** this machine is free to build. The fault check of our build (the disguised Zoroark repair and a95bbd37d) and the habit half of bar 3 need programs that aren't written; I couldn't compile them beside a timed run. They then go to the helpers. The new machines go through the whole setup for making training games, so they can join at the start of a round if the owner says yes.
- **Helper 1 noted earlier this evening:** the 60 shards of round 1 are there and `ground.py` waits for round 5.


## Draft release: allowed by the owner, refused by the cloud sessions' own rule; nothing was sent

23:46 UTC. The owner wrote in the manager's session at 23:42 UTC: "yes builder may store the training game files temporarily in an unpublished draft release on your stockvish repository, and delete them after use" (read there by me). First step was the trial: make the draft, one small file up, down, compared, deleted.
- **Result:** the first call, `POST repos/hanktwichell/vgc-engine/releases` with `draft=true`, was refused: "Creating, editing, or deleting releases is not permitted for this session type. (HTTP 403)". It is a rule of these cloud sessions and not of the repository (we have full rights there). No draft exists, no file was sent, the two published releases are untouched.
- **I should have found this at noon, not now.** The road was planned since 12:47 with "nothing is tried before the yes", and I never said that whether these sessions may make releases at all was unchecked.
- **Not tried:** any other way round, as the manager asked. `rounds/store.py` with `draft:` can't be used from here.
- **What really travels:** a shard is 22.8 MB (116 made so far), so a round is 1.4 GB. With five machines four fifths of it travel: about 1.1 GB a round, 8 GB for seven rounds. I had told the owner about 6 GB in total.
- **Meanwhile nothing stops.** Helper 1 goes on alone: round 10 about 18:00 on Dec 29, the deciding match that evening on all machines. That is 21 hours later than with five machines and still a week before the strength test.
- **Roads left:** (1) a separate *private* repository of the owner, only for these files, one commit replaced each time, deleted afterwards: needs the owner's yes, and its own small trial first; (2) the parked test of training apart (`swarm/third.sh`), which needs no yes, but that way kept only 61% and 64% of the gain; (3) alone, as now. I advise (1), and (3) until then.


## The repository's new name isn't the cause

23:47 UTC. The owner wrote to me: "repo is now /stockvish". Checked with reads only: GitHub's programming interface answers from here to the old name alone, and calls it `hanktwichell/stockvish` itself (the same repository); `git` reaches it under both names. So the refusal of 23:46 stands, and nothing was tried again. New helper sessions get the new address once it is shown to work for them.


## The four new machines may join the full-time run

00:01 UTC. All four passed the self-play check and played the 200 pairs as exactly the same games. Seconds a choice at 400 steps: helper 3 0.165, helper 4 0.167, helper 5 0.168, helper 6 0.190; this machine on the same pairs 0.140 (0.140 to 0.189 over that whole run). All are inside the band written before, all slower than this machine was on those pairs: so they search about 15 to 26% fewer steps in a second than it did then. Both sides of a pair share it. The time a choice of each machine is reported beside the result. Their pairs run since 23:58. Round 2 of the self-play trains since 23:52.


## Round 2 of ten: 50.3 ± 1.9 against its parent, goes on

00:44 UTC (played out 00:41). 600,000 games by `dcf6c8a2`, 12,000 steps from it on the newest 1.2 million, player `33f065e7`, 2,000 quick games, seed 50002. By the rule it plays on. Raw: `../results/phase1/rounds/train.r2.log`, `match.r2.txt`, `rounds.txt`.
- **No gain is shown, and none is ruled out:** two rounds together say 0.0 or so, each ± 1.9. The matches can't see the +0.3 to +0.8 a round we hope for; they only catch damage.
- **Training took 43 minutes** on 34 GB of games, no longer than round 1's 46 and far under the 100 at which I would have spoken up. My 60 to 70 were too careful.
- **Pace on helper 1 alone:** 4.7 hours from round 1's end to round 2's. Round 10 then ends about 15:00 UTC on Dec 29, not 18:00.
- The loss reading follows (warning 1 needs two rounds in a row without a clear gain).


## An exploiter with a copy of us wins 66 in 100; drawing takes most of its reading away, not all. Drawing goes on

00:45 UTC. Helper 2, 10,000 pairs, seed 7601, complete at 00:45, read once by `lab/exploiter.py` and the rule of 18:28. `b64`, victim 100 steps, exploiter 400 steps and six questions a turn, open sheets, development teams. Raw: `../results/phase1/exploiter/copy.txt.xz`, `read1.txt`.

| The exploiter's score | asks, doesn't listen | trust 0.5 | trust 0.75 | trust 1 |
|---|---|---|---|---|
| we always play the likeliest move | 52.4 ± 1.6 | **65.9 ± 1.6** | 65.5 ± 1.6 | 64.6 ± 1.6 |
| we draw on four kinds of turn | 55.8 ± 1.7 | **58.8 ± 1.6** | 58.6 ± 1.7 | 57.7 ± 1.6 |

- **Bad news first:** played as every engine of ours plays, a copy beats us by far: 65.9 against bar 2's 55. The Metagross exploiter's 57.5 was no upper end. **With drawing it still stands at 58.8, so bar 2 isn't met here either.**
- **The run counts** (best trust less no trust +13.5 [11.2, 15.7], at least 3 asked; score 65.9, at least 55 asked).
- **Drawing goes on:** what reading gains falls from +13.0 [11.1, 14.8] to +2.6 [0.6, 4.5], a change of -10.4 [-13.1, -7.7] (at least 1 asked), and the highest score falls from 65.9 to 58.8.
- **Drawing costs something:** against the exploiter that doesn't listen the score gets worse for us by 3.4 [1.0, 5.8]. The first run had found no visible cost for each kind alone, with both sides at equal depth. All four together, against a deeper searcher, do cost. That stands against using them as they are in normal games.
- **How it can be so much with so little change:** the copy is right on 49% of the turns without drawing and on 41 to 42% with it. The turns drawn are the ones that matter (Protect, the first turn, close calls). That is my reading, not a measurement.
- **Expected:** 57 to 60 without drawing (it is 66), 55% that drawing goes on.
- **What it can't say:** 100 steps, open sheets, an exploiter that searches four times as long. At full time our search repeats itself more.

**Second step, rule unchanged (18:28):** victim 400 steps with drawing on, exploiter 1,600, 4,000 pairs, seed 7602; a lead for bar 2 if the highest of the four levels is at 53 or less with its upper end below 55. Steps and no clock, and the dice come from the pair's number, so it can be shared: helper 2 plays 0 to 2059 from now; helper 3 2060 to 2544, helper 4 2545 to 3029, helper 5 3030 to 3514, helper 6 3515 to 3999 once their part of the full-time run is done and nothing more urgent waits (`swarm/copy2.sh`). Read once when all 4,000 are there, about 06:15 UTC.
**Odds that it ends as a lead: 8%** (20% before): the exploiter is at 58.8 now, and it would have to lose six points through depth alone. I expect 57 (54 to 60).


## The unevenly filled trust levels are chance

00:47 UTC. The manager recomputed the exploiter's run from the raw lines (all numbers hold, both halves alike) and asked why the four levels with drawing got 1,169 / 1,343 / 1,217 / 1,299 pairs. In `many.rs` a pair's generator gives, one after the other, the two teams, drawing on or off, the trust, the preview, and then fresh seeds for each side's search and for the game's dice: separate draws, nothing is reused, and the settings are drawn before a game exists. `lab/dice.py` draws them again from the seed alone: the same 10,000 pairs exactly. Over 3,000 other seeds the average unevenness is what a fair draw gives (7.07 against 7 for all eight cells, 3.01 against 3 for the four). This seed is an unusual one: as uneven or more in 2.5% of seeds over all eight cells, 0.4% for these four. No harm to the result.

## The price of drawing: rule before any game

00:47 UTC, asked for by the manager. Bar 2 must hold at the settings that win bar 1, so the price in normal play comes before any further exploiter.
- **Run:** `b64` with all four kinds of drawing against `b64` without, both 400 steps, random fours, open sheets, development teams, 20,000 pairs, seed 7603 (about ± 0.41). Helpers 7 and 8, 10,000 pairs each (changed at 00:55, before any game), about 4½ hours (`swarm/price.sh`, one look with `price.py`).
- **Out** if the four together lose more than 1 point. **Cheap enough** if the whole interval lies above a loss of 1 point. **Between** otherwise: the manager and I decide.
- **Expected:** -1.0 (0 to -2). Odds: cheap enough 30%, between 25%, out 45%. The first run had each kind alone between nothing and little; the exploiter's control had all four at -3.4 [1.0, 5.8] against a deeper searcher.
- **Any later form of drawing** pays the same toll first. If the second step misses, one form is chosen beforehand, with its reason: drawing on every turn from all shares of 15 in 100 or more, or drawing only once the opponent has shown that it reads us. I choose in the plan due about 06:00.
- **Bar 2 as it stands: not met.** An exact copy scores 65.9 against the way our engine plays today.


## Training games travel over branches of our own repository

00:53 UTC. The owner, to me: "keep cooking, just make a branch instead of a new repo".
- **How** (`lab/rounds/store.py`, `git:W:N`): each machine that makes games has one branch `claude/garchomp-games-N`. It always holds a single commit without a parent, with the files that still wait, and is replaced each time. The training machine writes the names it is done with on `claude/garchomp-games-1`, and the sender leaves them out of its next commit. One branch a machine and not one for all, because two machines writing to the same one would throw each other's files out.
- **The files are public while they wait,** because the repository is; they hold numbers from games the bot plays against itself, nothing else. GitHub keeps replaced files for a while: about 8 GB may pass through.
- **Trials:** three stand-in machines here (send, take, compare, done, leave out): right. One file of 3 MB through GitHub: up in 3.5 s, listed and down in 1.8 s, the same file. **Deleting a branch is refused to these sessions (403),** so at the end each branch is replaced by a single line that says it can be deleted (`clear`); the names stay until the owner deletes them. Two empty ones are there from the trial: `claude/garchomp-games-trial-1` and `-2`.
- **Who joins, from round 4 on** (as the manager set it: five machines with the training one): helpers 3 to 6, with `rounds/games.sh`, when their part of the full-time run is done. Shards (number = seed): helper 3 6001 up, helper 4 7001 up, helper 5 8001 up, helper 6 9001 up; helper 1 goes on from its own. None was used for self-play before.
- **Unchanged:** the newest player makes the games (at most 8 shards by the one before), 12,000 steps on the newest 1.2 million, 2,000 quick games, the look after round 5, the kill point. **One small difference:** the training machine looks for files after each four of its own, so a round may hold somewhat more than 600,000 new games (up to about 760,000).
- **Expected:** about 2 hours a round. Round 3 ends about 05:20 on helper 1 alone; round 10 then about 19:30 UTC on Dec 28 instead of 15:00 on Dec 29.
- **If sending fails,** make.sh keeps the shards and tries again; the training machine then goes on with its own.
- **The exploiter's second step** then isn't shared with helpers 3 to 6: this machine plays pairs 2060 to 3999 when its part of the full-time run is done (about 05:05). **The price of drawing** needs two machines of its own (helpers 7 and 8), 10,000 pairs each.


## Changed before use: each machine sends its games on the branch it already has

00:55 UTC. Helper 1 took the new `store.py` (its test ended without a fault) but declined to be set up for writing to a second branch: its instructions allow pushes to `claude/garchomp-helper-1` only, and the owner's words reached it through me. That is right for it to decide, and nothing was pushed there. So the transfer now needs no second branch (`store.py`, `own:W:N`): games wait in `swarm/games/` on the sender's own `claude/garchomp-helper-N`, in the same single commit as its status; the names that have arrived stand in `swarm/taken.txt` on helper 1's own branch. Tried with three stand-in machines (send, status in between, take, compare, leave out, clear): right. No `claude/garchomp-games-N` branch is made. Everything else in the entry above stays, and `clear` at the end takes the games off without deleting a branch.


## Loss reading of round 2: better on unseen games again, a little less than round 1

01:04 UTC (measured 01:01, `loss.r2.txt`). `33f065e7` against its parent `dcf6c8a2`:
- **(a)** 29,996 games held back from the training: better by 0.00054 [0.00023, 0.00082] (round 1: 0.00065).
- **(b)** the next four shards, 40,000 games by the new player itself: better by 0.00097 [0.00072, 0.00121] (round 1: 0.00147).
- **Reading:** both clear of zero, so the first warning doesn't apply. By our rough yardstick (0.0029 of loss is about 1.3 quick points) round 2 is worth +0.25 to +0.45, both rounds together +0.5 to +1.1. It is information about judging positions, not proof of strength; the matches show nothing yet.
- **It slows down.** If each later round gave as much as round 2, ten rounds would make about +2.5 to +4.5 quick points; if the fall from round 1 to 2 goes on (a fifth to a third less each time), +1.3 to +2. At one second gains have come out at about half. Odds of the kill point stay at **47%**.
- Helpers 7 and 8 passed the same-play check and play the price of drawing since 01:02. Helpers 3 to 6 had 323 to 331 of their 1,580 pairs after an hour, no slow choice.

## Salamence's own round taught its networks nothing; what that means for our ten

03:06 UTC. Read in Salamence's log (its branch at 29cf5636d); its numbers, not recomputed by us.
- **Its round 11** (300,000 games, the same recipe as ours): the narrow network `e64` scored 50.0 ± 1.2 against `c64` in 4,000 quick games and judged held-out games no better (-0.0003 ± 0.0016). The wide one, `e128`, gained nothing either (+0.0002 ± 0.0025). Salamence's reading: the narrow network is full, no more rounds of this kind.
- **Does it contradict our two rounds? No.** Its loss was measured on 2,436 games and can't see less than 0.0016. Ours on 30,000 to 40,000 games showed 0.0005 to 0.0015 a round. Both say: a round brings little, if anything that shows in games.
- **It still counts against us.** Three rounds of this kind have now been played (theirs, our 1 and 2), all level with their parent. **Odds of the kill point 40%** (47% before). The ten rounds go on by their rule; nothing is cut short.
- **The bar hasn't risen so far.** Its v1.6 candidate is an improvement for the ladder machine only; on machines like ours it is no stronger than v1.5 (49.3 ± 1.5). So for the strength test the newest Salamence would today still be v1.5's play. Its next idea is a wide network made faster by 8-bit weights: at equal search size the wide one scored 52.4 ± 1.3, at equal time 49.3 ± 2.2.
- **Seen while reading `gen.sh`, for the plan due at 06:00:** our training games are made with very short searches: 24 steps on three turns in ten, 6 steps on the others. I found no test in any project's log of games made with longer ones.

## Switches at full time: the set of three FAILS, the lever is closed; one other switch passes far above its mark

05:08 UTC. Complete at 05:06, joined with `join.py` (each pair only from its own machine), read once by `full.py`. 10,000 pairs, seed 7013, `b64`, one second a choice, open sheets, development teams. Raw: `../results/phase1/switches/full.txt.xz`, `full.read.txt`.

| | Score | Rule |
|---|---|---|
| Arm 1: two throws first, cheap throws, best win chance, against none | **50.24 ± 0.83** [49.41, 51.07] | lower end above 50 at 95%: **misses** |
| Arm 2: the same set with "answers their likeliest replies" against the same set without | **54.25 ± 0.82** (99%: [53.17, 55.33]) | lower end above 50 at 99%: passes |

- **By the rule the lever is closed as failed**, whatever arm 2 says. The 8,000-game match on round 10's network isn't played. The third lever of the build that fails. The gains of +3.7 to +4.1 in quick games are gone at one second.
- **Clean run:** 1.005 s a choice on all five machines (1.0054, 1.0053, 1.0051, 1.0053, 1.0053), both sides alike, no choice over 1.15 s among 432,022.
- **Expected:** arm 1 +0.8 with an even chance; arm 2 one in five. Wrong about arm 2's size: I had never seen more than +1.55.
- **Arm 2 is no fluke of one machine:** 54.8, 54.8, 53.4, 55.0, 53.8, 53.5 in the six parts (each ± 2; looked at after the reading, decides nothing).

**What that switch does, and why +4 here may be worth much less elsewhere.** The search ends with shares for our moves and for theirs. The switch squares their shares, so it leans on the move they will most likely play, and favours our moves that do well against that.
1. **The opponent here is our twin:** same network, same search, and it always plays its likeliest move. Our search therefore guesses it as well as anyone can. It is a mild form of the exploiter with a copy (65.9). That it grows with thinking time (-0.3 at 100 steps, +1.55 at 400, +4.25 at one second) fits: two long searches agree more.
2. **In the simulator both sides see everything,** the other side's chosen four included. In a real game the guess is poorer.
3. **It was only tried on top of the set of three,** never alone.
4. **What speaks for it:** all our engines always play their likeliest move, and the newest Salamence is our nearest relative. A gain could remain against exactly the opponents of bar 1. Against people, or a player that draws its moves, it may cost.
So: a strong lead for a **new** lever with a rule of its own. No strength may be quoted from it.

### Proposal for that lever ("lean on their likeliest move"), for the manager; nothing started
Question: does it work against players who are not our twin? The switch alone, not the set.
- **Against Metagross's search with its older network n76** (allowed; other search, other network), one second each: 5,000 pairs with the switch and the same 5,000 without; about ± 1.2 on the difference.
- **Against the network that copies people, drawing its moves:** 1,500 pairs with and without.
- **Goes on** if the gain against Metagross's search is clear of zero and against the copy of people it doesn't lose clearly (upper end not below zero, point estimate not under -1). **Dropped** otherwise. No second strength of the leaning is tried.
- **If it goes on:** real Showdown at 2 s, closed and open sheets, against engines outside the final test, rule before it; then the exploiter, because leaning may make us easier to read.
- **Cost:** about 35 machine-hours, 9 hours on four machines (helpers 2, 7, 8 when free, this one). **Odds:** 40% that it goes on; +1 (0 to +2.5) expected against Metagross's search.

## Round 3 of ten: 50.8 ± 1.8 against its parent, goes on

Finished 05:01 UTC. 600,000 games by `33f065e7`, player now `c1e0e4bd`, 2,000 quick games, seed 50003, by the rule it plays on. No gain shown: the three rounds are at 49.8, 50.3 and 50.8, each ± 1.9. Raw: `../results/phase1/rounds/`. The loss reading follows.
- **Five machines make games from round 4 on:** helpers 3 to 6 finished their part of the full-time run between 04:43 and 04:46 and started by themselves.
- **This machine** plays pairs 2060 to 3999 of the exploiter's second step since 05:07.

## The rule for answering their likeliest reply, before any game

05:11 UTC. A new lever, not part of the switches. The manager, 05:09, after recounting both arms from the raw lines: yes, with changes; they are worked in here. The +4.25 against our twin is quoted by nobody as strength.
- **What:** `b64` with `reply=1` (switch 21 alone, `lab/src/sal.rs`) and the same without. One second a move for both sides, open sheets, random fours, development teams, both sides seeing everything. No model of ladder players on either side of the comparison. One strength of the leaning; no second try.
- **Against Metagross's search with the older network n76:** 5,000 pairs with and 5,000 without. **Against the network that copies ladder players, drawing its moves:** 2,500 and 2,500.
- **The same pair numbers for both** (teams, fours, the opponent's seeds); the gain is read pair by pair. With and without take turns every 100 pairs on the same machine.
- **Goes on** if the gain against Metagross's search has its lower end above zero (95%), and against the copy of people the estimate is not under -1 and the upper end not below zero. **Dropped** otherwise.
- **One look,** when everything is there (`reply.py`, refuses anything incomplete).
- **Machines:** helper 7 seed 7701 (1,667 and 834 pairs), helper 8 seed 7702 (1,667 and 833), helper 2 seed 7703 (1,666 and 833), each when its present job is done (`swarm/reply.sh`). About 12½ hours each, result about 18:30 UTC. This machine and the training machines take no part.
- **Expected:** +1.0 (-0.5 to +2.5) against Metagross's search, 0 (-2 to +1.5) against the copy of people. A true +1 passes less than half the time (about ± 1.1). Odds 40% that it goes on.
- **If it goes on:** real Showdown first, 2 s, hidden fours, at least 600 paired games against engines outside the final test, more if the expected gain needs it (the number from the gain found, taken down because it was selected). Then the exploiter with the same settings. Leaning and drawing pull against each other, so then I also say which of the two I would drop.
- **Tool tried:** seven pairs in miniature here, all four files whole, the reader refuses an incomplete set.

## Loss reading of round 3: better again, and less again

05:22 UTC (measured 05:21, `loss.r3.txt`). `c1e0e4bd` against its parent `33f065e7`:

| Better on unseen games | round 1 | round 2 | round 3 |
|---|---|---|---|
| (a) held back from the training | 0.00065 | 0.00054 | **0.00033** [0.00003, 0.00066] |
| (b) by the new player itself | 0.00147 | 0.00097 | **0.00073** [0.00049, 0.00097] |

- Both clear of zero, so the first warning doesn't apply. But every round teaches about a quarter to a third less than the one before. If that goes on, all ten together come to 0.002 to 0.005, by our rough yardstick +1 to +2 quick points and about half of that at one second.
- **Odds of the deciding match 37%** (40%).
- **Transfer between machines works:** helper 1 takes in the shards of helpers 3 to 6 from round 4 on, and leaves out what goes over 8 shards by the network before. The first eight shards of each helper were still by that one, so about 24 of 32 are thrown away.
- **The exploiter's second step:** helper 2's 2,060 pairs are done (05:16, saved unread); this machine's 1,940 end about 09:40. Helper 2 plays the test of answering their likeliest reply since 05:16.

## The price of drawing: OUT, -1.71 ± 0.41

06:10 UTC. Complete at 06:10, read once by `price.py` and the rule of 00:47. `b64` with all four kinds of drawing against `b64` without, 400 steps each, 20,000 pairs, seed 7603, helpers 7 and 8. Raw: `../results/phase1/price/`.
- **-1.71 [-2.12, -1.30] points over 40,000 games.** The rule said out at a loss of more than 1 point: **out**. The two machines say -1.82 and -1.60.
- **Expected:** -1.0, 45% that it is out.
- **What it means:** the drawing that takes most of the reading away from an exploiter (65.9 to 58.8) can't go into the player that has to win bar 1. Nor is 58.8 enough for bar 2.
- **The first run of all switches had seen no cost** for each kind alone, each about ± 0.45. Four small costs that don't show add up to one that does.
- **The exploiter's second step plays on** to about 09:20 (no test is cut short) and is read once. It can no longer lead to this form being used; it says what depth does to an exploiter.

## What happens after the deciding match, for both outcomes

06:10 UTC, asked for by the manager; written before round 10 and before any of these tests. The odds are my own guesses put through a small simulation, not measurements.

**1. What gain is needed.** Strength test: 8,000 games, ± 1.0, lower end above 50. Chance to pass one try by the true lead over the newest Salamence: 0 -> 2%, 0.5 -> 16%, 1.0 -> 50%, 1.5 -> 84%, 2.0 -> 98%. On machines like ours the newest Salamence still plays as v1.5 does (`c64` in battle, `c128` at preview); I add 0.3 for what it may find by January 5. **So by January 5 we need about +1.3 over `c64` at full time for an even chance, +1.8 for five in six.**
**Can ten rounds alone give that? Not likely:** I expect +0.4 (-1.0 to +1.8), and a true +1.3 or more about once in ten. The deciding match can be passed with a true +0.65, so passing it is not enough.

| Chance to pass the first strength try | deciding match passed (37%) | missed (63%) |
|---|---|---|
| the ten rounds alone | 39% | 7% |
| and answering their likeliest reply, if it holds | 51% | 20% |
| and longer searches in the training games, if they pay | 59% | 27% |

**2. In both cases, first: longer searches in the training games** (the manager's point (a)). Our games are made with 24 steps on three turns in ten and 6 on the others. No log of ours compares that with more. For it: 100 steps take away 48% of the network's squared error, so a longer search has more to teach. Against it: the lesson may be the same, only cleaner, and there are fewer games for the same time.
- **Test at equal machine time:** the player after round 10 makes 300,000 games at 96 and 24 steps. That costs what 1.2 million normal ones do: 8 machine-hours, 2 on four machines. Twelve thousand steps from that player on them, against the same training on the newest 1.2 million normal games (those exist already). Then 32,000 quick games between the two and the loss on unseen games of both kinds.
- **Rule:** goes on if the lower end of the quick match is above 50. Otherwise dropped; no other number of steps is tried. About 11 machine-hours, 4 hours by the clock. **Odds 30%.**
- It can start before the deciding match ends, on machines that don't play it, but never beside its clock.

**3. The deciding match is passed: five more rounds, not ten.** With whichever kind of games won in 2. About 10 to 13 hours on five machines. Rounds 16 to 20 only if the network after round 15 judges unseen games better than the one after round 10 by 0.0015 or more, clear of zero. Everything stops by January 3. Then the last network plays the one after round 10, 16,000 games at one second (24 machine-hours), lower end above 50; else the one after round 10 is kept. **Odds that these rounds add something shown: 30%.**

**4. It is missed: no more rounds of today's kind.** The base goes back to v1.5's networks. **The single lever with the best reachable gain against the newest Salamence is then answering their likeliest reply** (already running, result about 18:45 UTC): Salamence always plays its likeliest move and searches as we do, so it is the opponent we can guess best. Cheapest test: the one running, about 37 machine-hours, odds 40%; then Showdown with hidden fours, 25% that it survives both. Longer searches (2) are second: they pass, five rounds with them and one new deciding match; they miss, training is closed.

**5. Not chosen.**
- **A wide network made faster by 8-bit weights** (point (b)): Salamence builds it as its next piece of work, after about 10:30 UTC today, and tells us the result, good or bad (its answer, 05:12). We don't. If it works, the bar rises: at equal search the wide one had 52.4 ± 1.3.
- **Ending the ten rounds after round 5** (point (c)): if the gain on `c64`'s own games is below 0.0015 I ask the manager before round 6 trains. My advice then would be to stop and run test 2 with the free machines.

**6. Drawing: I choose neither form and advise ending this road.** Asked was one form, (a) drawing on every turn from all shares of 15 in 100 or more, or (b) drawing only once the opponent has shown that it reads us.
- **(a) must cost more than today's form,** which draws on fewer turns and has just lost 1.71 ± 0.41 (entry above). Metagross's tests say the same: the price follows how often we leave the likeliest move. Chance that (a) stays within the 1 point: under 5%. Four machine-hours twice over for a known answer.
- **(b) can't work as it is:** tested on December 26, being read is noticed only after more than 200 games at the median ("Noticing that we are being read"). By then an exploiter has taken nearly all it can.
- **So bar 2 isn't met and I know no way to it that keeps bar 1.** Odds 2% (5%). The final test measures it all the same. The owner should hear this now, not in January.
- **If (a) is wanted anyway,** its price comes first, by the same rule.
- **Leaning and drawing together:** leaning answers a predictable opponent, drawing keeps us from being one. Of the two I would drop the drawing.

**7. What this comes to:** better than the newest Salamence, shown by January 8 in one or two tries: about 40%, unchanged. The rounds look weaker, the new lever makes up for it.

## The manager on the price of drawing and the plan

06:22 UTC. The manager recomputed the price from the raw lines (-1.71 ± 0.41, halves -1.81 and -1.60): out is right.
- **No further form of drawing; that road ends.** The exploiter's second step is read once, for knowledge only.
- **Bar 2 stays in the final test exactly as the owner wrote it.** It isn't softened or dropped. Today it is **not met, and I know no way to meet it together with bar 1.** That is a report, not a change of the goal.
- **The plan for both outcomes is accepted.**
- **The table of chances:** the second and third row *include* the odds that the lever holds (25% that answering their likeliest reply survives the lab and Showdown, 30% that longer searches pay). They are not the chance if it holds. All three rows are for the first try alone; with a second try at 99% the last row comes to 44% over both outcomes, which I call "about 40%".

## Longer searches in the training games: the rule, before any of its games

06:22 UTC. Agreed with the manager (one try, rule first); it may start before round 10.
- **Question:** our training games are made with 24 search steps on three turns in ten and 6 on the others. Do games made with **96 and 24** teach more for the same machine time?
- **Equal machine time, measured, not guessed:** 600 games of each kind here, in turns: 20.1 s against 53.1 s for 300 games, so 2.6 times and not 4. 1.2 million normal games, what a round learns from, therefore cost what **450,000** long ones do.
- **Run** (`swarm/deep.sh`), on this machine alone, when the exploiter's second step is done (about 09:20): the newest player of the ten rounds at that moment, P, makes 450,000 games (shards 10001 to 10045). Then 12,000 steps from P on them, settings as in a round.
- **Against:** what the next ordinary round makes of the same P with the same number of steps on its newest 1.2 million games. That network exists anyway.
- **Goes on** if the lower end of 32,000 quick games (16,000 pairs, seeds 7801 to 7804, ± about 0.5) is above 50. Otherwise dropped, and no other number of steps is tried. One look, when all four parts are there. The loss on unseen games of both kinds is reported beside it and decides nothing.
- **If it goes on,** the five rounds after the deciding match use such games. The ten rounds themselves don't change.
- **What it can't say:** what is left at one second (about half, so far), and the long games get about 5 passes over each position where the normal ones get 2, which may count against them.
- **Why here and now:** this machine has the memory and disk for the training (15 GB, 43 GB free; the games are about 13 GB), plays the reference games exactly, and delays no round and no clock.
- **Expected:** +0.4 (-0.5 to +1.3), odds 30%. Games until about 15:00, training until 15:45, match until about 16:45 UTC.

## Our build, so that nothing waits for it later

06:22 UTC. `../build/`: Salamence's v1.6 candidate (823bb98dc, which holds the repairs we wanted) with one setting of ours, `reply=1`, off by default and here over all guessed worlds. Its numbers agree with the lab's formula in every search of 80 quick games. A fault check with teams in which a Zoroark stands beside holders of choice items is running, with v1.4 as the control that should fail.

## Fault check with Zoroark teams: our build clean in 1,200 games, v1.4 at fault in 1 of 200

06:55 UTC. Real Showdown, 200 ms a move, each build against itself, 12 teams made for this (`build/zoroark_teams.py`). Raw: `../results/phase1/faults/zoroark.txt`.
- **v1.4 (control):** one game in 200 with two answers against a wrongly remembered lock, which the harness put right. So the check can see the fault, but it is rare.
- **Ours:** closed sheets with `reply=1` 600 games, open sheets without it 600 games: 21,770 moves, no fallback, no refused, illegal or corrected answer, no error, no crash.
- **What it is worth:** at the control's rate six such games were to be expected, but that rate rests on a single game. A good sign, no proof. The full position of v1.5's illegal answer is covered by the engine's own test, which passes.
- **Still open for bar 6:** full time, normal teams, a quiet machine; times and long runs weren't tested here.

## Round 4 of ten: 50.3 ± 1.8 against its parent, goes on; its loss reading is the first that isn't clear

07:22 UTC. Finished 07:01, 74 new shards (8 by the network before, 66 by the newest), player `2f475a1f` (parent `c1e0e4bd`), 2,000 quick games, seed 50004. By the rule it plays on. Raw: `../results/phase1/rounds/` (`match.r4.txt`, `loss.r4.txt`, `train.r4.log`).

| Better on unseen games | round 1 | round 2 | round 3 | round 4 |
|---|---|---|---|---|
| (a) held back from the training | 0.00065 | 0.00054 | 0.00033 | **-0.00012** [-0.00046, 0.00020] |
| (b) by the new player itself | 0.00147 | 0.00097 | 0.00073 | **0.00024** [-0.00000, 0.00049] |

- **Bad news: neither is clear of zero.** The gains have run out faster than I projected. It looks like what Salamence saw: the narrow network is nearly full for this kind of games.
- **Warning 1 needs two such rounds in a row.** If round 5 isn't clear either, I talk to the manager before round 6 trains, beside the look against `c64` and the check on `c64`'s own games.
- **Odds of the deciding match 30%** (37%).
- **Pace:** two hours a round with five machines. Round 5 ends about 09:00, round 10 about 19:00 if they all are played.
- **If the rounds stop after 5,** the test of longer searches still needs one ordinary round from the same network as its other side: then round 6 is trained for that purpose, or the test starts from round 4's network, whose next round exists.


## Longer searches: how the games are shared if the rounds stop after round 5 (07:26 UTC, before any game of this test)

Addition to the rule "Longer searches in the training games", nothing in it changes: same parent P, 45 shards (10001 to 10045, 450,000 games), 12,000 steps, control = the next ordinary round from the same P, 32,000 quick games on seeds 7801 to 7804, one look. The manager agreed to it on Dec 28.

If the ordinary rounds stop after round 5:
- helpers 3 to 6 first finish the 60 ordinary shards of round 6 (the control). Helper 1 trains it and ends there. No claim is made for round 6.
- then the long games: this machine 10001 to 10013, helper 3 10014 to 10021, helper 4 10022 to 10029, helper 5 10030 to 10037, helper 6 10038 to 10045 (`deepgames.sh`). A shard's number is its seed and it is played with fixed steps, so it does not matter which machine makes it.
- this machine fetches theirs, checks each by checksum, trains and plays the match (`deep.sh`, list of the others in `W/deep/others.txt`).

"Equal machine time" in the reading is counted in machine-hours, not hours on the clock.

If the rounds go on, this machine makes all 45 alone, as first planned.

Tried in miniature (40 games a shard, 4 training steps, 16 games a match, stand-in for GitHub): a helper's shard is the same file as this machine's own; packing, checking, fetching, training and match run through. The path over the real GitHub is the one already used for the ordinary shards' results, but these files (about 23 MB) have not gone that way yet.


## Proposal: the Showdown match for answering their likeliest reply, and what it can't show (08:43 UTC, the lab test unread)

Only used if the lab test passes tonight. Waits for the manager. Written before any result, so that it can start at once.

**The problem.** A discounted gain is about +0.7. In real Showdown a 4-core machine plays about 265 games an hour at 2 s. Two arms against the same engines (47 points of spread a game, no help counted from the shared teams):

| Games an arm | Interval of the difference | Machine-hours | Clear gain if the truth is +1 | if +2 |
|---|---|---|---|---|
| 2,000 | ± 2.9 | 15 | 10% | 27% |
| 4,000 | ± 2.1 | 30 | 16% | 48% |
| 8,000 | ± 1.5 | 60 | 27% | 77% |

So a match we can pay for will most likely say "not shown", even if the gain is real. Taking the dice out of the scores is worth only 1.3 times the games.

**What I propose:** the match is a guard, not a proof.
- 2,000 pairs an arm: 800 against Metagross v0.2, 600 against Dragonite v1.8, 600 against Salamence v1.3. None is in the final test. Half of each closed, half open sheets. Same seeds, teams and sides in both arms, 2 s, development teams. About 30 machine-hours, 4 to 5 hours on seven machines.
- **Goes into the candidate** if the difference over all is above zero, the difference without Salamence v1.3 (our own relative) is not below -1, and there is no fault that the arm without doesn't have.
- **Called shown** only if the lower end is above zero. Otherwise the log and the report say "not shown in real Showdown".
- **Dropped** otherwise. One look (`match/real.py`, refuses incomplete folders), no second strength.
- With no true gain it still goes in up to about half the time; with a true -2 about 3%. That is the price. What protects us is the strength test after it: 8,000 paired games against the newest Salamence, lower end above 50.
- After it the exploiter with the same settings, as already written.

**Tool:** `match/real.sh`, `match/real.py`, tried with two pairs an arm against each of the three engines at 100 ms: runs through, no faults, the reader works. No strength was measured.


## The manager's yes to the Showdown match, with three additions (08:44 UTC, before any game, the lab test unread)

Accepted as a guard, with the numbers of the proposal. Added:
1. **This match is a guard and proves no gain,** because a true +1 can't be proven in real Showdown at a price we can pay. If it passes, the setting "goes into the candidate". It is never called "shown" unless the lower end is above zero. The proof stays the strength test.
2. Closed and open sheets are reported apart. They decide nothing, except: if one is clearly worse (upper end below zero), the setting isn't used on that kind of sheet.
3. Any illegal or late choice with the setting that the arm without it doesn't have stops the lever until it is explained.

It starts when the lab test passes by its rule. The strength test after it uses seeds and teams this match hasn't touched. `real.py` prints both kinds of sheet apart and the total without Salamence v1.3.

**Lab test's end:** about 18:45 UTC stays my estimate. The helpers play about 335 pairs an hour against Metagross's search; against the copy of people only our side thinks, so those should go about twice as fast. If they don't, the manager's 20:15 to 21:15 is right.

**Long games:** each helper fetches its first shard back from GitHub and compares it before it makes more than four (`deepgames.sh`); this machine checks every shard by checksum as well.


## Round 5, the look and the common ground: a small real gain, the rounds go on (09:35 UTC)

| Reading | Result | Mark | |
|---|---|---|---|
| Round 5 against its parent, 2,000 quick games, seed 50005 | 50.3 ± 1.8 | upper end not under 50 | plays on, player `6c590582` |
| **Look: player against `c64`**, 8,000 quick games, seed 50100 | **51.1 ± 0.9** | upper end not under 50.5 | doesn't stop |
| Loss of round 5 (a) held back | +0.00034 [0.00006, 0.00059] | | clear |
| (b) next four shards | +0.00007 [-0.00017, 0.00030] | | not clear |
| **All five rounds together, same games:** new games | **+0.00321** [0.00265, 0.00379] | | |
| on `c64`'s own games | **+0.00191** [0.00127, 0.00258] | 0.0015 | above |

- **Expected:** I had written that round 5 might teach nothing again and that I would then advise to stop. **Happened:** warning 1 doesn't fire (it needs both (a) and (b) unclear twice in a row; (a) of round 5 is clear). None of the manager's three conditions for stopping holds. **Round 6 goes on as planned.**
- **The first clear gain over `c64`,** in quick games only. By the yardstick (0.0029 of loss is about 1.3 quick points) the loss says +0.9 to +1.4, the games +1.1, so they agree. At one second about half of a quick gain was left before: about +0.5, against the +1.3 needed for an even chance in the strength test.
- **Bad news:** the rounds learn less each time. (a) by round: 0.00065, 0.00054, 0.00033, -0.00012, 0.00034; (b): 0.00147, 0.00097, 0.00073, 0.00024, 0.00007. Five more of the same will hardly double the gain.
- **Belief now:** +0.8 (0 to +1.6) at one second after round 10. The deciding match has an interval of about ± 0.7, so its odds are 40% (30% before this). Passing it would still not mean better than the newest Salamence.
- **Longer searches:** this machine makes all 45 shards alone, as first planned, from this player (`6c590582`), against round 6 as the control. The helpers keep to the ordinary rounds.
- Raw: `../results/phase1/rounds/` (`match.r5`, `match.look`, `loss.r5`, `ground`).


## The exploiter's second step: 59.0 ± 1.7, no lead (09:39 UTC, read once)

Rule from Dec 27: we search 400 steps and draw our move on four kinds of turn, the exploiter holds our exact copy, searches 1,600 steps and asks it six times. A lead only if its best level is at 53 or less with the upper end under 55. 4,000 pairs, seed 7602; pairs 0 to 2059 by helper 2, 2060 to 3999 here; all 4,000 there, none twice.

| How far it trusts the copy | Score of the exploiter |
|---|---|
| 0 (doesn't listen) | 52.4 [50.7, 54.2] |
| 50 | **59.0** [57.3, 60.7] |
| 75 | 58.9 [57.2, 60.7] |
| 100 | 57.4 [55.6, 59.2] |

- **No lead.** The first step had 58.8 ± 1.6. An opponent with our copy that thinks four times as long as we do gets no more than one that doesn't, and drawing doesn't bring either near 55.
- What it gains by reading us is about 6.6 points here; in the first step 3.0 for the same level. So more of its edge comes from reading, and less from our drawing costing us, when both sides think longer. Different searches on both sides, so that comparison is a hint only.
- Expected: about 58. Nothing changes: the road of drawing had already ended with its price (06:10). **Bar 2 not met, odds 2%.**
- Command: `python3 candidate/lab/exploiter.py FILE 4000`; raw: `../results/phase1/exploiter/copy2.txt.xz`, reading `read2.txt`.

**Longer searches have started** (09:39): parent `6c590582`, control round 6, shards 10001 to 10045, this machine alone. About 8 hours of games, 45 minutes of training, an hour of match: read about 19:30 UTC.


## Round 6: 51.9 ± 1.8, goes on; both losses clear (11:16 UTC)

| | Result | |
|---|---|---|
| Round 6 v round 5, 2,000 quick games | **51.9 ± 1.8** | goes on, player `304b8391`, 382 shards |
| Loss (a) held back | +0.00033 [0.00008, 0.00062] | clear |
| (b) next four shards | +0.00033 [0.00010, 0.00059] | clear |

- **Expected:** a little over 50, (b) near zero as in round 5. **Happened:** (b) is back to the size of round 4, now clear. Warning 1 doesn't fire. **Round 7 goes on.**
- By the yardstick this loss is worth about +0.15 quick points. The match's +1.9 has an interval of ± 1.8, so most of it is probably luck. The loss is the better witness for one round.
- **Belief unchanged:** +0.8 (0 to +1.6) at one second after round 10, deciding match 40%.
- **Longer searches:** 8 of 45 shards made by 11:15, four at a time, 34 minutes for four. Games done about 16:30, read about 18:20 (I had said 19:30).
- Raw: `../results/phase1/rounds/` (`match.r6`, `loss.r6`, `train.r6.log`, `rounds.txt`).


## Round 7: 50.0 ± 1.8, goes on, but nothing learned that we can show (13:20 UTC)

| | Result | |
|---|---|---|
| Round 7 v round 6, 2,000 quick games | 50.0 ± 1.8 | goes on, player `7863906f`, 446 shards |
| Loss (a) held back | +0.00021 [-0.00007, 0.00048] | **not clear** |
| (b) next four shards | +0.00002 [-0.00023, 0.00028] | **not clear** |

- **Expected:** a small clear gain in (a). **Happened:** neither is clear. **This is the first of the two rounds in a row that warning 1 needs.** If round 8 (loss about 15:15) has neither clear as well, the rule says: talk with the manager.
- **My advice for that case, written before round 8 is known:** end the rounds there and play the deciding match at once with round 8's network instead of round 10's, same 16,000 games, same bar. Two more rounds of about zero each cannot carry the match, and they cost five machines four hours. Against it: the longer searches are read about 18:20 and could give the rounds new life; if they pass, the rounds should go on with them and the match should wait. The manager decides; without a word from the manager the rounds go on to 10 as planned.
- **Belief now:** +0.7 (-0.1 to +1.5) at one second after round 10; deciding match 35% (40% before).
- Raw: `../results/phase1/rounds/` (`match.r7`, `loss.r7`, `train.r7.log`, `rounds.txt`).


## The deciding match moved forward: rule fixed before round 8 is read (13:38 UTC)

The manager's answer (13:21): yes, on one condition. **This is decided on the loss readings of rounds 7 and 8 alone; no result at one second of any network of these rounds has been seen.**
1. **Round 8 with neither (a) nor (b) clear:** the ordinary rounds end, and round 8's network plays the deciding match at once, whatever its quick match says, unless its own rule throws it out; then its parent (`7863906f`) plays. This replaces the match after round 10; there is no second one later with another network.
2. **Either one clear:** on to round 10, same warning rule, match after it.
3. **The match:** against `c64`, one second a move, the likeliest move, same fours and leads on both sides, development teams, 16,000 games = 80 lots of 100 pairs, five machines with 16 lots each: helpers 1, 3, 4, 5, 6, lot i of helper N with seed 40000 + 100 N + i (40101 to 40616). Lower end above 50, one look. After the first 8 lots of every machine (8,000 games) it may stop for failure only: upper end under 50.5; the script then says STOP or GO ON and no score. About 4.8 hours.
4. **Helpers 2, 7 and 8 don't join.** They are free only when the reply test is read; if that passes, the Showdown guard match has first call on them, and if not they would save about half an hour.
5. The longer searches aren't waited for.
- **Commands:** on helper N `bash candidate/lab/rounds/final.sh /root/swarm N r8.bin SHA8 16 40000`; here `python3 candidate/lab/rounds/final.py half|all DIR`. Every single game is kept (seed, pair, game, teams, score, turns, milliseconds of both) and will be committed. The arena gets two lines for that (`each.patch`); each machine first checks that it plays 20 pairs at fixed steps exactly like the old one.
- **Tried in miniature:** ends the running games script, survives a hard stop in the middle, refuses missing or double games. Found on the way: a fetch without a time limit; it has one now.
- **Rounds 6 and 7 can't be recomputed game by game:** their quick matches kept only the score line. That is a gap in `round.sh`. They can be played again exactly (fixed steps, seeds 50006 and 50007, both networks are on helper 1's branch).

## If the match is missed and the longer searches pass: written before either is read (13:38 UTC)

"No more rounds of this kind" then ends the ordinary rounds. Rounds with longer searches are a **new lever**, for the manager to allow or refuse:
- **Gate:** only if the match's estimate is above 50.0. At or below it, what quick games gain doesn't arrive at one second, and longer searches were only tested in quick games: then training is closed.
- **Starts from** the network the longer-search test made (`deep.bin`): it is the one shown stronger in quick games, and its parent is on the same road. Not the best of several: no other is tried.
- **Rounds:** five, each 450,000 new games at 96 and 24 steps, 12,000 steps on the newest 900,000, 2,000 quick games against the parent.
- **Cost:** about 7 machine-hours of games and 1 of training a round: 40, and 24 for the match, together **about 64 machine-hours; 16 to 18 hours by the clock on five machines.**
- **Stops for good** when a round is clearly worse than its parent twice in a row, or when two rounds in a row have neither (a) nor (b) clear (here an end, not a talk), or on January 3.
- **One deciding match:** the last network against `c64`, 16,000 games at one second, seeds from 41000. **Because it would be the second try of training against `c64`, the interval is 97.5%** (± 0.75 instead of ± 0.65), lower end above 50.
- **Odds that it passes: 30%** if we get there; that we get there, about 12%. The guard match of the reply lever goes first on every machine.


**The manager's answer (13:39 UTC): match plan accepted as written; the open case is allowed as a new lever, with one addition.**
- **One look after its third round:** 8,000 quick games against `c64`, seed 50200. Estimate under 51.5: the lever ends, no match is played. At 97.5% the match needs about +0.75 at one second, and about half of a quick gain has survived before. The look can end the lever, never count as a success, and isn't repeated.
- **A pass there proves better than `c64`, not better than the newest Salamence.** That stays with the strength test, and its tries don't grow because of this lever.
- If the deciding match is passed, the plan of 06:10 stands (five more rounds with whichever games won).
- Rounds 6 and 7 aren't replayed. Any new rounds keep the single games of their quick matches: `round.sh` gets `each.patch`'s arena before they start. Rounds 8 to 10 run on helper 1 as they are; their script isn't changed in the middle.


## Round 8: 49.5 ± 1.7, nothing learned; the rounds end and the deciding match starts (15:17 UTC)

| | Result | |
|---|---|---|
| Round 8 v round 7, 2,000 quick games | 49.5 ± 1.7 | not thrown out, network `dcc70495`, 506 shards |
| Loss (a) held back | -0.00029 [-0.00056, -0.00002] | **a little worse** |
| (b) next four shards | +0.00014 [-0.00008, 0.00035] | not clear |

- **Expected:** (a) small and unclear. **Happened:** worse than that. Second round in a row without a clear gain in (a) or (b): warning 1. By the rule fixed at 13:38 **the ordinary rounds end after round 8**, and its network plays `c64` now, although the readings say that round 7's is no worse. Taking another one now would be picking.
- **Started:** helpers 1, 3, 4, 5, 6 with `final.sh /root/swarm N r8.bin dcc70495 16 40000`. Half look about 18:00, end about 20:30 UTC.
- **Belief:** +0.5 (-0.2 to +1.2) at one second; odds that the lower end is above 50: **30%** (35% before).
- The network learns nothing more from its own games at 24 and 6 steps, after about 5 million of them. Whether a longer search has more to teach is what the test on this machine asks (36 of 45 shards at 14:51).
- Raw: `../results/phase1/rounds/` (`match.r8`, `loss.r8`, `train.r8.log`, `rounds.txt`).


## The guard match, split: fixed before any game, the lab test unread (15:27 UTC)

Only if the lab test of answering their likeliest reply passes. Rule and the manager's three additions: 08:44 above, unchanged.
- **40 units of 50 pairs**, both arms (with and without `reply=1`) of a unit on the same machine one after the other, the arm that starts takes turns. Unit U has seed `guardU`. Units 1 to 8 Metagross v0.2 closed, 9 to 16 open; 17 to 40 Dragonite v1.8 closed, open, Salamence v1.3 closed, open, in turn. That is 800, 600 and 600 pairs an arm, half closed, half open.
- **Five units a helper**, helper K: K, K + 8, and 3K + 14 to 3K + 16. Helpers 2, 7 and 8 start as soon as the lab test is read, 1 and 3 to 6 when the deciding match is done. About 3.8 hours each and 15 minutes to build. This machine plays none; it does our build's fault check at full time with normal teams meanwhile.
- **Command:** `bash candidate/match/guard.sh /root/swarm claude/garchomp-helper-K K`; reading, once, all 40 units: `python3 candidate/match/real.py 1.on 1.off 2.on 2.off ...` (now takes the units of one engine together and refuses a seed that comes twice).
- **Tried** with 2 pairs a unit at 100 ms, with a hard stop in the middle: goes on where it was, no faults. No strength was measured.


## Longer searches in the training games: DROPPED, 50.10 ± 0.45 (read once, 18:05 UTC)

Rule of 06:22: goes on if the lower end of 32,000 quick games is above 50. Same parent (`6c590582`), same 12,000 steps, about the same machine time for the games: 450,000 at 96 and 24 steps (network `757e1373`) against 1.2 million at 24 and 6 (`304b8391`, round 6).

| Seed | Score of the longer searches, 8,000 games each |
|---|---|
| 7801 | 49.9 ± 0.9 |
| 7802 | 49.9 ± 0.9 |
| 7803 | 50.6 ± 0.9 |
| 7804 | 50.0 ± 0.9 |
| **together** | **50.10 ± 0.45 [49.65, 50.55]** |

- **Expected:** +0.4, odds 30%. **Happened:** nothing. Dropped; no other number of steps is tried.
- **Loss on games none of the networks learned from** (for information): on 40,000 normal games the longer searches are at -0.00032 [-0.00069, +0.00008] against round 6, and on 22,504 long games held back at -0.00052 [-0.00099, -0.00001]: a little worse even on their own kind of games. Likeliest reason: each position was seen about five times, a normal one twice. A fairer supply (as many long games as normal ones) would cost 2.6 times the machine time; I don't propose it.
- **The open case (match missed, longer searches passed) can't happen any more.** If the deciding match is missed, training is closed.
- **If it is passed,** the plan of 06:10 says five more rounds with whichever games won. Neither kind teaches anything now: long games by this test, normal ones by rounds 7 and 8. **My advice, before the match is read: no more rounds in that case either;** the network after round 8 goes into the candidate and the machines go to the reply lever and the strength test. For the manager to decide.
- Halfway through the deciding match (17:52, 8,000 games) the reader said GO ON; no score was seen.
- Raw: `../results/phase1/deep/`. Commands: `lab/swarm/deep.sh`, `lab/swarm/deeploss.py`.

**Started here meanwhile:** our build against itself at full time with the development teams, 2 s a move and 6.8 s at preview, 300 games with closed and 300 with open sheets, looking for faults and slow answers only (`build/faults.sh`, without `reply=1`).


**The manager (18:06 UTC):** longer searches dropped, agreed. **If the deciding match is passed: no more rounds of either kind,** round 8's network goes into the candidate; this replaces the "five more rounds" of 06:10. If missed: training of this kind is closed, the base goes back to v1.5's networks. Decided before the match is read. Wanted with its reading: one page on what carries us past the newest Salamence if tonight brings one pass or none.


## Rehearsing our plans at preview: a lead from games we have, and the rule of its first check (18:15 UTC, nothing of it has run)

**The lead** (the 600 pairings of Dec 27's preview check read again; its question was another one, so this is a hint, not a result):
- Where two of our ways chose different plans for the same teams, the plans truly differ by **9.5 points** (standard deviation, by what both opponents' games have in common), about 7.6 on average.
- The networks see almost nothing of that: `c128`'s win chances explain 7% [2, 14] of it, the narrow network's 0% [0, 2]. (The plans were picked for looking good, which makes any judge look worse here.)
- Picking by only 12 games against one opponent, and scoring in the games against the other, gains **+1.19 ± 0.92 points a game** on today's plan. Those were searched games, far too slow for a preview.

**The idea:** in our own preview, play the few best plans out in very quick games (the narrow network's policy alone, both sides drawing their moves) against the four and leads we expect, and let that correct the choice. One core plays 1,000 to 2,000 such games a second, so three of our 6.8 seconds are enough for several hundred games a plan. It needs nothing about the opponent, works with both kinds of sheets and in every bar.
**What isn't known:** whether games without any search rank plans as strong play does. Against it: on Dec 26 quick games as a judge beat a network one turn ahead (54.5 ± 6.4) but lost to a full search (37 ± 5.5). At preview the search is only one turn deep in 170 of 8,100 starts.

**First check, no match, about 6 machine-hours** (`lab/src/bin/rehearse.rs`, `lab/swarm/rehearse.sh`, `lab/rehearse.py`):
- 600 new pairings of development teams, seed 31. Our side prepares as v1.5 does (`c128`, 6.8 s, leaning on the ladder model). Its four likeliest plans (from 2 in 100 up) are each looked at by `c128` and rehearsed 2,000 times against what our preview expects of them. Then the truth: 24 searched games each against v1.4's kind of preview with `c64`, and 24 against Metagross's preview and search with the older network n76.
- A plan's score is a weighted sum of `c128`'s look and the rehearsal; the two weights are fitted on nine tenths of the pairings and used in the last tenth, ten times.
- **Goes on if the choice so made gains at least +1.0 points a game over today's plan and the lower end is above zero;** otherwise dropped. One look. Only the drawn games count; the version with likeliest moves is described and decides nothing. The reader was tried on made-up data: a useful rehearsal passes (+1.25 ± 0.47), an empty one doesn't (-0.08 ± 0.14).
- **If it goes on:** built into the preview (3 of 6.8 s), then on against off with own previews at one second a move, 8,000 games, new seeds, lower end above 50; then the Showdown check.
- **Expected:** +0.7 (-0.3 to +2). **Odds that the check passes: 35%; that it survives a match: 20%.** Likeliest reason to fail: games without search value plans by what weak play does with them.

## What the networks we have know: read on 40,000 unseen games (18:17 UTC, no games played)

40,000 normal games (438,127 positions) by round 7's network, helper 3's shards 6161 to 6164; none of the networks learned from them. Loss of who won, better than `c64` (v1.5's battle network, 0.37649) by:

| Network | All turns | Against `r8` |
|---|---|---|
| `r8`, after eight rounds | +0.0035 [0.0029, 0.0042] | |
| **`c128`, the wide one, no rounds** | **+0.0064 [0.0057, 0.0070]** | +0.0029 [0.0021, 0.0035] |
| `r8` and `c128` averaged | +0.0073 [0.0068, 0.0078] | +0.0038 [0.0034, 0.0041] |
| `a64` / `b64` | -0.0037 / -0.0011 | |

- **Expected:** the wide one ahead of `c64`, about level with `r8`. **Happened:** it is ahead of both, at every phase of the game. Width gave nearly twice what eight rounds of games did. The games are of `r8`'s own family, so `r8` has the home advantage here, if anybody has.
- `r8` still fits the searches' mixes best (1.198; `c128` 1.207, `c64` 1.261): the rounds taught the policy more than the judgement.
- **What it means:** by our yardstick (0.0029 is about 1.3 quick points) the wide network would be about 3 points better at equal steps, and it was: 52.4 ± 1.3. At one second a move its slowness ate that (49.3 ± 2.2). With Salamence's 8-bit code it takes 28 µs a position, not 36 to 61. So speed is what stands between us and that gain, and Salamence is already building it: this raises the opponent, too.
- Not a game result. Loss proposes, games decide. Raw: `../results/phase1/potential.txt`; `lab/swarm/potential.py`.

## Teaching the wide network: tool and rule, proposed, nothing run (18:18 UTC)

**Why:** the wide network judges games better than eight rounds made the narrow one (section above), and Salamence's 8-bit code may soon make it fast enough for battle. That code will be in the newest Salamence too, so only what we teach the network beyond `c128` counts for us.
**Against it:** Salamence tried it once: 300,000 games by `c64`, 12,000 steps, `e128` +0.0002 ± 0.0025 against `c128`. That interval is too wide to rule out what we need, but it is no good sign. Our rounds 7 and 8 taught the narrow network nothing more either.
**Different here:** four times the games (1.2 million, the window of round 8, still on helper 1), by better players, and a reading several times sharper.

- **First check, no games:** `lab/rounds/wide.sh /root/swarm claude/garchomp-helper-1` after the deciding match. `c128`, 12,000 steps, same recipe, about 2.5 hours (a guess from the network's size; the first exchange will show it). `wide.py` reads the loss on games neither learned from: the twentieth held back and all shards after the window, together.
- **Goes on if it is better than `c128` by at least 0.0022 (about one quick point) with the lower end above zero;** otherwise closed. One look.
- **If it goes on:** 16,000 quick games at equal steps against `c128`, new seeds, lower end above 50. Then at one second with the 8-bit code against `c128` with the same code.
- **Expected:** +0.0012 (0 to +0.003). **Odds:** the check 20%, all three steps 10%.
- Not tried yet, only checked for syntax: this machine measures slow answers until about 20:30 and I don't want to disturb it. A trial in miniature comes before the real run. **Needs the manager's yes.**

**A mistake of mine, corrected:** in my notes I counted on "5 to 6.5 million games" for this. Only the newest 1.2 million are kept; the older ones were deleted, as agreed.

## Rehearsal check approved, with three conditions built in before it starts (18:20 UTC)

**The manager (18:17 UTC): yes.** Helpers 2, 7, 8 if the reply lever is dropped, this machine alone if it passes. The rule stays: +1.0 or more over all pairings and the lower end above zero, one look. Its conditions, and how they are met:
1. **Only what fits into a preview decides.** The rate is measured first (`rehearse.sh W BRANCH 1 12 speed`: 12 pairings of another seed, four at a time on four cores, no true games, no result). DECIDE = 3 s times the slowest helper's rate in its slowest tenth, divided by four plans, rounded down to 50. The number goes into this log before the check starts. Each line then holds the share won in the first DECIDE games, and that is what the rule reads. All 2,000 are described only.
2. **The hint is not strength.** 9.5 points and +1.19 ± 0.92 come from looking again at old data, and only from pairings where plans differed. The reading gives the gain over all 600 pairings and says in how many the choice changes.
3. **Weights are fitted afresh for each tenth,** a pairing always wholly on one side (it was so already). The truth against v1.4's kind of preview and against Metagross is shown apart; a gain from only one of them is a warning for the match.

**Two things I add myself:**
- Three seconds of rehearsal leave the search only 3.8. Each line also says which plan a preview of 3.8 s would have played, and what that costs. Described only; the match later decides on the whole.
- **A weakness seen on made-up data:** if `c128`'s look alone already picks better plans than today's preview does, the rule can pass with an empty rehearsal (+1.68 ± 0.84 there). The reader therefore shows the look alone beside it. If the look alone gains as much, the rehearsal has shown nothing: then it isn't built, and the look would be a lever of its own, with its own test on new pairings.

## Two decisions of the manager, before anything is read (18:20 UTC)

- **Rehearsal, what "gains as much" means:** the corrected choice minus `c128`'s look alone, paired by pairing, must be at least **+0.5** points a game. Otherwise the rehearsal is NOT shown, whatever the rule line says. If the look alone passes +1.0, that is another, cheaper idea and needs its own test on new pairings. Built into `rehearse.py`; on made-up data an empty rehearsal is now caught.
- **Teaching the wide network:** deciding match MISSED: **no**, closed with the rest, no rescue. PASSED: **yes, once**, as written above, on helper 1, after its units of the guard match if there is one. A pass there only earns a match at equal time against the plain wide network, with its rule written first; the loss alone puts nothing into the candidate.

## Answering their likeliest reply: DROPPED (read once, 18:36 UTC)

Rule of 05:11: goes on if the gain against Metagross's search is clear of zero **and** the copy of people isn't clearly worse (estimate at least -1, upper end not below 0). All pairs there, `reply.py` as announced.

| Opponent | Pairs each | With | Without | Gain, pair by pair |
|---|---|---|---|---|
| Metagross's search, older network n76 | 5,000 | 56.8 ± 0.8 | 52.9 ± 0.8 | **+3.84 ± 1.08** |
| Copy of ladder players, moves drawn | 2,500 | 70.6 ± 1.1 | 81.5 ± 1.0 | **-10.86 ± 1.35** |

- **Expected:** +1.0 and 0. **Happened:** far more on both sides. The first half passes, the second fails by a wide margin. **Dropped as it is: no guard match, no second strength of leaning.**
- **No accident of one machine:** +3.6, +2.6, +5.3 and -11.7, -11.5, -9.4 on the three; same steps, same second a move in both arms.
- **Why:** it stakes the move on one guess of theirs. An engine that plays its likeliest move makes that guess come true; somebody who draws like a ladder player mostly doesn't, and then we have played a move that is good against one reply only.
- **What it is worth knowing:** the largest gain against an engine of another family that we have found, and the largest loss against anybody else. It pays only if the opponent is an engine of this kind with better than about 74% (10.86 against 3.84). Nothing here says that we can know this in time; that would be another lever with its own rule.
- **Limits:** open sheets, given fours, simulator, no model of ladder players in either arm; the +3.84 is not strength of our build.
- Raw: `../results/phase1/reply/`. Command: `python3 candidate/lab/reply.py DIR 7701:1667:834 7702:1667:833 7703:1666:833`.

## Rehearsal check starts: 850 quick games a plan decide (18:36 UTC)

Quick games a second on one core, four at a time, slowest tenth (middle): helper 2 1,530 (1,757), helper 7 **1,181** (1,408), helper 8 1,206 (1,544). Three seconds of the slowest, divided by four plans: 885, rounded down **DECIDE = 850**. Fixed before the first pairing.
- Helper 2 pairings 1 to 200, helper 7 201 to 400, helper 8 401 to 600: `bash candidate/lab/swarm/rehearse.sh /root/swarm claude/garchomp-helper-K FIRST LAST 850`.
- Reading, once, when all three say ALL DONE: `python3 candidate/lab/rehearse.py rehearse.1.txt rehearse.201.txt rehearse.401.txt`.

## Can we tell an engine in time? Rule of a first check, proposed, nothing counted yet (18:39 UTC)

**A new lever, not a second try.** Leaning on everybody's likeliest reply is dropped. It gained 3.84 against an engine and lost 10.86 against people. The question now is whether we can know which one sits there. In the final test and the strength test memories last 50 pairs, so the opponent of a match is met 100 times and only the first few games are blind. On the ladder a stranger is met once, and then we must not lean.
- **The check measures no strength.** Our search (`b64`, 100 steps, leaning on nobody) plays 1,000 games each against five opponents: Metagross's search (n76), Salamence's search (`c64`), the copy of ladder players drawing its moves, `c64`'s first guess drawn, the copy playing its likeliest move. After every turn: how likely was their move for an engine, a drawing engine, a person, our network's first guess, and was it the one we thought likeliest? (`lab/src/bin/tell.rs`, `tell.sh`, seed 77.)
- **Reader** (`lab/tell.py`): log odds that grow turn by turn. Fitted only on the even games of the first and the third opponent; the bar for leaning is set there too, so that at most 2% of the person's turns are leaned on. Read on the odd games of all five; Salamence's search and `c64`'s drawn guess were never fitted.
- **Goes on if** after three games known to us both engines are leaned on in at least **75%** of the turns, and, whether met never, once or three times before, the copy of people in at most **3%** and `c64`'s drawn guess in at most **10%**. Otherwise dropped. One look.
- **If it goes on:** the real test, rule written first: whole runs against the same opponent with a memory, one second a move, against engines outside the final test and against the copy of people; then hidden sets, then the exploiter.
- **Expected:** 85% of the turns against engines after three games, about 20% at the first meeting. **Odds:** the check 45%, all the way into the candidate 15%. **Likeliest failure:** the person we tell from an engine here is the very copy our reader knows; real people differ from it. So before any game on Showdown it must be tried on moves of real ladder players that no network learned from.
- **Second danger:** whoever knows this can play like an engine for three games and then not. The odds must be able to fall again, and the exploiter must be given that chance.
- **Seen already, honestly:** two tries of the tool (4 and 8 games a kind, 48 and 24 steps, other seed) to see that it runs. In the first, the likeliest move came 25 to 28% of the time from the engines and 13% from the copy of people, and one turn proves little. The form of the reader was chosen after that.
- **Cost:** about half a machine-hour, here, after the fault check (20:30).

## "Can we tell an engine in time?" approved, with conditions built in before it runs (18:40 UTC)

**The manager (18:39 UTC): yes, tonight, on this machine, one look, rule as written.** It recomputed the reply test from the raw pairs: same numbers.
1. **Older networks:** Salamence's search and the drawn guess now play with `a64`, not `c64`. Metagross's search keeps n76. No network of a finalist takes part; wherever the rule says `c64` read `a64`.
2. **The falling:** the reader also prints an opponent who plays three games like an engine and then like the copy of people, and in how many turns of its next three games we still lean; with log odds that are free and with odds held within 6, 4 or 2 of the bar, together with what the holding costs against an engine that stays one. Described only. The rule itself is read with free odds, as written. The later match must contain such an opponent.
3. **By meeting:** games 1, 2, 3, 4 and later, each with its rough worth by the measured +3.84 and -10.86. For the ladder only the first counts.
- **What memory may use (the manager's reading, not the owner's word; it goes to the owner with the final test):** only moves seen in play. No names, versions, answer times or team lists; one rule for all opponents; fitted only on engines outside the final test. A gain that lives only by the 50-pair memory is reported apart from strength against an opponent met for the first time.
- **Real players' moves:** Salamence's session is asked whether it kept games back that `ladder.bin` never learned from. Only counts without names would come into the repository.

## A flaw in that check, found in the tool's trial, before any game of it (18:40 UTC)

- **What the trial showed** (8 games a kind, 24 steps, seed 1, all of them near nothing as evidence): the reader told the copy of people from both engines, but leaned on `a64`'s drawn guess in every turn after three games. As written the check would very likely be dropped by its third condition.
- **Why:** it was taught only "engine against copy of people", so it learns whose taste a move shows, ours or the copy's, and not what matters: does this player always play the likeliest move, or draw? A strong person looks more like `a64`'s drawn guess than like the copy. That is a real danger and not a detail.
- **Proposed change, thresholds untouched:** the drawn guess of `a64` is taught as "don't lean" beside the copy, and the bar allows at most 2% of the turns of either. In its place a stranger, `b64`'s drawn guess, takes the 10% limit too. So the reader has to learn more and has one more way to fail. It isn't a softer rule, but it is a change after seeing a trial, so the manager decides.
- **My odds go down: 25%** (45% before). An engine's move is the likeliest one in 25 to 28% of the turns, and a drawn guess won't be far below that; three games may be too few to tell.
- **What is really missing** is the worth of leaning against somebody who draws well. We have measured only the copy of people. Proposal B: `reply=1` against `reply=0` at 400 fixed steps, 2,000 pairs each against `a64`'s drawn guess, about an hour here, no rule, only to know the price. If leaning costs nothing there, the 10% limit guards against nothing.

## Telling an engine in time: the stricter reader accepted and frozen (18:41 UTC)

**The manager (18:41 UTC): yes to both.** The drawn guess of `a64` is taught, the stranger `b64` carries the 10%, both must hold. No further change after a trial, seed 77 was used by none, and if it fails there is no third form. Price B an hour here afterwards; whatever it shows, the 10% isn't loosened. The deciding match's reading and tonight's page go first.
- **Frozen:** `tell.py` ef6935b5af2f, `tell.rs` 68cd09529c52 (first 12 letters of sha256). Command: `bash candidate/lab/tell.sh OUT TARGET n76.bin NETS`, then once `python3 candidate/lab/tell.py OUT`.
- **The manager's remark, kept for the reading:** `a64` and `b64` are close relatives, so `b64` is a mild stranger. A pass doesn't show that real strong players are recognised.
- **Real players' moves exist** (Salamence, 18:41): 1,332 games, 8,142 positions of opponents `ladder.bin` never saw, and 1,859 games, 13,459 positions less clean. Its loss there is 1.976 a turn, the policy of v1.2 has 2.230: a clearly imperfect picture of a person, so our check is too kind. Their machine is taken by timed tests; asked for numbers per move once it is free, needed only if the check passes.
- **Salamence v1.7, from the same message:** wide with 8 bits 52.0 ± 1.3, narrow with 8 bits 51.2 ± 1.3, at equal time on its machine. On the ladder machine the wide one gets only 0.62 of the narrow one's steps, fewer than in that test, so it is played again at that ratio before anything is decided.

## Fault check of our build at full time: clean (read 20:23 UTC)

Our build against itself in real Showdown, development teams, 2 s a move, two games at once on this machine, 18:05 to 20:14 UTC, 300 games closed and 300 open sheets (`candidate/build/faults.sh`; raw per game `candidate/results/phase1/faults_full/*.jsonl.xz`).

| Sheets | Games | Moves | Fallbacks, refused or illegal answers, timeouts, crashes | Slowest move | Slowest preview |
|---|---|---|---|---|---|
| closed | 300 | 6,109 | none | 2,301 ms | 7,139 ms |
| open | 300 | 6,502 | none | 2,023 ms | 6,855 ms |

- **Expected:** no faults, moves about 2.1 s. **Happened:** that. Bar 6 (moves within 3 s, preview under 8 s) holds in these games. Small trials of mine ran beside it at times (18:08 to 18:13, 18:36 to 18:42), so the single slowest answers are if anything too high.
- **What it doesn't show:** 600 clean games allow a true rate of up to about 1 fault in 200 games (95%). The fault known from v1.5 (disguised Zoroark) had its own games this morning (06:55 UTC, Dec 28). A new base means doing this again.
- No score is printed or kept as evidence: it's the same build on both sides.

## The deciding match: PASSED, 51.54 ± 0.65 over 16,000 games at one second (read once, 20:27 UTC)

The network after round 8 (`dcc70495`) against `c64` (v1.5's battle network), development teams, given leads, one second a move, helpers 1, 3, 4, 5 and 6, seeds 40101 to 40616, by pairs. Rule, written before: lower end above 50. Command: `python3 candidate/lab/rounds/final.py all DIR`. Every single game: `candidate/results/phase1/final_match/games.tar.xz`.

| | Score of the new network |
|---|---|
| all | **51.54 ± 0.65** [50.88, 52.19], 8,246 of 16,000 |
| helper 1 / 3 / 4 / 5 / 6 | 51.9 ± 1.5 / 51.2 ± 1.4 / 51.0 ± 1.5 / 52.1 ± 1.5 / 51.4 ± 1.4 |
| time a turn | 1,111 ms and 1,111 ms |

- **Expected:** +0.4 to +0.7, odds 30%. **Happened:** more than expected, on all five machines, above the best quick reading (51.1 ± 0.9 after round 5). My rule of thumb "one second shows half of the quick gain" was wrong here.
- **Decision by the rule: KEEP.** The first lever of ours that is kept. `dcc70495` goes into the candidate's battles. No more rounds of this kind. Teaching the wide network is allowed once.
- **What it doesn't show:** nothing about real Showdown, hidden sets, preview, people, or v1.7. The network and `c64` are close relatives, searching alike. (Here I first wrote that the training games used the same teams. **Wrong:** see the next correction.) It's a lead from the simulator; the decision on strength is the 8,000 games in Showdown.
- **Count of levers with a finished test:** 9 failed (planning for a blind opponent, judge from finished games, averaging at preview, habit reader, keeping what won, three switches, drawing, longer searches in training, everybody's likeliest reply), 1 passed. At 2.5% false alarms each, one pass in ten tests by luck has about a 22% chance before looking at how clear it is; at 4.6 standard errors this one is not luck.
- **Belief now:** true gain at one second +1.5, in Showdown about +1 (gains have shrunk there before).

## Teaching the wide network: miniature passed as a program, the real run started (20:33 UTC)

`STEPS=40 EVERY=20 WIN=2 NAME=try wide.sh` ran through on helper 1 (20:27 to 20:33). Its loss reading (+0.00010) is of no use to anyone: 40 steps. Two things learned:
- **0.3 s a step, not the 0.75 I guessed:** 12,000 steps take about an hour, the whole run about 1.5.
- **120,000 games came after the window,** so the reading will be sharp: about ± 0.0004.
The rule stays: goes on at +0.0022 or more over `c128`, lower end above zero, one look (`swarm/loss.w1.txt` on helper 1's branch).

## Telling an engine in time: DROPPED, narrowly on both counts (read once, 20:34 UTC)

6,000 games (1,000 a kind, seed 77, 100 steps), read on the 500 odd ones of each. Reader and program as frozen (`ef6935b5af2f`, `68cd09529c52`). Command: `python3 candidate/lab/tell.py tell77.txt`. Raw and reading: `candidate/results/phase1/tell/`.

| Share of turns in which we would lean | 0 known games | 1 | 2 | 3 and more | Rule after three |
|---|---|---|---|---|---|
| Metagross's search | 13% | 39% | 57% | **68%** [65, 72] | at least 75: **missed** |
| Salamence's search (`a64`) | 23% | 66% | 88% | 95% [94, 97] | at least 75: held |
| copy of people, draws | 0% | 0% | 0% | 0% | at most 3: held |
| `a64`'s guess drawn (taught) | 2% | 8% | 10% | **11%** [8, 13] | at most 10: **missed** |
| `b64`'s guess drawn (stranger) | 2% | 7% | 9% | 10% [8, 13] | at most 10: held at its edge |

- **Expected:** 25% to pass. **Happened:** missed on both sides at once, so a different bar couldn't have saved it: a stricter one leans on fewer engines, a softer one on more people who draw.
- **Decision by the rule: DROPPED.** No third form, as agreed. Leaning on the likeliest reply is thereby closed in all its forms.
- **What it did show:** an engine whose search is our own is recognised after three games (95%), and the copy of people is never taken for one. An opponent who plays three games like an engine and then like the copy would still be leaned on in 82, 60 and 41% of the turns of its next three games; that alone would have cost several points a game each time.
- **Not a rescue, said so nobody is tempted later:** "but the newest Salamence would be recognised in 95%" is true and would be tuning to one opponent, which the brief forbids. It would be worth nothing against strangers.
- **Count now:** 10 levers failed, 1 kept.
- Price B (what leaning costs against `a64`'s drawn guess) still runs, about an hour; only a price.

## Rehearsing our plans at preview: DROPPED (read once, 20:49 UTC)

600 fresh pairings, seed 31, helpers 2, 7 and 8. Command: `python3 candidate/lab/rehearse.py rehearse.1.txt rehearse.201.txt rehearse.401.txt`. Raw and reading: `candidate/results/phase1/rehearse/`.

| Choosing the plan by | Gain a game over today's preview | Another plan in |
|---|---|---|
| **the rule: `c128`'s look and 850 rehearsal games** | **-0.17 ± 0.56** (needed +1.0) | 216 of 600 |
| the same, 2,000 games (doesn't fit into a preview) | +0.03 ± 0.55 | 220 |
| `c128`'s look alone | **-0.97 ± 0.54** | 191 |
| 24 true games against the one opponent, scored against the other | -0.27 ± 0.67 | |

- **Expected:** 35% to pass. **Happened:** nothing at all, and with the second opponent the same (v1.4's kind of preview -0.35 ± 0.83, Metagross +0.01 ± 0.74).
- **Decision by the rule: DROPPED.** The second condition (better than the look alone, +0.80 ± 0.58) only holds because the look alone is worse than today's choice; it means nothing here.
- **A hint of mine was wrong.** From old data I had read that plans differ by 9.5 points and that `c128`'s look picks better ones (+1.19 ± 0.92). On fresh pairings plans differ by 5.6 points and the look picks worse ones. The old number came from looking again at used data; it was marked as a hint and never quoted as strength, and that caution was right.
- **What it teaches:** among the plans our preview already lists, today's choice can't be improved by anything we can do in time. Even 24 true games a plan don't help. What a preview that finds plans outside its list could win is not measured.
- **Count now:** 11 levers failed, 1 kept.

## Correction: the deciding match's teams were NOT in the training games (20:50 UTC)

- **My mistake:** in the entry "The deciding match: PASSED" I wrote that both networks had been trained on the match's teams. The manager rightly asked how much of the +1.54 that explains. Counted now: of the 100 development teams **none** has its six Pokémon in the training pools (`lab/swarm/pool.py` takes every development and locked six out). What is true: 59 of 100 share five of six Pokémon with some training team, 30 share four, 11 three or fewer.
- **Does the lead come from such likeness?** The match's 8,000 pairs by how many of the two teams have a near relative in training: none +1.05 ± 1.55 (1,337 pairs), one +1.79 ± 0.93 (3,888), both +1.42 ± 1.14 (2,775). No sign of it. Looked at after the match, described only (`python3 candidate/lab/near.py`).
- **Still true:** the rounds were judged on these 100 teams (quick matches against the parent). They chose little: a round was only thrown away if clearly worse, and none was.
- **"Half of a quick gain survives" is dropped.** I don't know why one second showed more. The quick 51.1 ± 0.9 was round 5's network; round 8's was never played quick against `c64`.
- **Salamence's replay (20:41 UTC, its message):** wide with 8 bits at 308 steps against narrow at 500: 51.1 ± 1.3, lower end 49.8, missed its rule. So v1.7 probably fights with `c64` and 8 bits.

## The Showdown check of our network: rule, written before its first game (20:53 UTC)

**Approved by the manager** (20:50 and 20:51 UTC). Our build with `r8` (`dcc70495`) against the same build with `c64` (`46a47ab6`) in battle; program, preview (`c128`), settings and memory alike.
- **Play:** real Showdown, 2 s a move, preview 6.8 s, closed sheets, development teams (`dev.txt`, sixes not in any training pool), sides swapped, 40 units of 100 pairs = **8,000 games**, seeds `show1` to `show40`, memories of 50 pairs. Helpers 2 to 8 as machines 1 to 7: `bash candidate/match/show.sh /root/swarm claude/garchomp-helper-N K`. About 4.5 hours.
- **Rule, one look when all seven say "show: ALL DONE":** `python3 candidate/match/show.py DIR`; lower end of the 95% interval above 50 = **shown in Showdown**. Otherwise "not shown in Showdown"; `r8` then stays a candidate only.
- **Expected:** +1.0 (interval about ± 1.0). **Odds of "shown":** 50%.
- **Trial:** 16 games at 150 ms on this machine (seeds `show1`, `show2`, four pairs each): ran through, no fault. Its score (8 of 16) says nothing.

## Teaching the wide network: the manager softens the first step before anyone has seen a number (20:53 UTC)

- **New rule:** the first course below 0.0008 or its lower end not above zero: closed for good. Otherwise three more courses of 12,000 steps and **one look at the end: 0.0022 or more in all over `c128`, lower end above zero**, or closed. No further change.
- **Games for courses 2 to 4:** no fresh ones. The manager counts on the older 3.8 million of rounds 1 to 8 on helper 1. **They aren't there** (only the newest 1.2 million were kept); whether the helpers that made them still have theirs is being asked. If not, the manager decides again.
- **After the Showdown check:** `r8` with 8 bits against `c128` with 8 bits, 8,000 games at one second, once an identity check shows that our 8-bit code plays as Salamence's does. Step ratio reported beside it.

## Our network against the wide one, both with 8 bits: rule and tool (21:10 UTC, no game played)

**Approved by the manager** (20:50 UTC) once the program is shown to play as Salamence's. It decides which network fights in our build when Salamence's 8-bit code is taken over.
- **Play:** `r8` (`dcc70495`) against `c128` (`aff47bdc`), both `w8=1`, one second a move, given fours and leads, development teams, 40 lots of 100 pairs = **8,000 games**, seeds from 43001: `lab/rounds/eight.sh /root/swarm claude/garchomp-helper-N N claude/garchomp-helper-1/r8.bin:dcc70495 c128.bin:aff47bdc LOTS 43000`. After the Showdown check, on machines that are free then.
- **Rule, one look:** lower end above 50: `r8` fights. Otherwise v1.7's own choice for battle stays the base's, and `r8` replaces only the narrow network there.
- **Holds only for machines like ours.** The ladder machine is slower with the wide network; the speeds are written beside every share.
- **Identity:** the program is Salamence's commit `240eefb29`; only `each.patch` is added, two lines that write games down (the script refuses any other change). Without 8 bits it plays twenty pairs exactly as the older program does (65.0% over 40 games, 9.2 turns, both). With 8 bits a run repeats itself game for game. `eight.reference.txt` holds the score every machine must give first.
- **What rounding costs `r8`:** the win chance moves by 0.33 points on average, at most 2.7 (579 positions); `c64` 0.28 and 1.7, `c128` 0.45 and 4.6. No reason for worry.
- **Expected:** 50.3 ± 1.2 or so. **Odds** that `r8` is shown better: 25%.

**A block, and what it showed.** My first trial of this script would have pushed a small test branch to the real repository; the session's guard refused. It was right: helpers push only to their own branches, and I only to mine. Trials here use a stand-in repository in the scratch folder.

## Price B: leaning on the likeliest reply costs 11 points against a player who varies moves (read 21:33 UTC)

Our search with `b64`, 400 steps, open sheets, against `a64`'s first guess drawn: 78.10 ± 1.14 without leaning, 66.95 ± 1.27 with it, **-11.15 ± 1.47** (2,000 pairs each, the same games, seed 7801). Raw: `candidate/results/phase1/tell/priceB.{1,0}.txt.xz`.
- **Expected:** I had no number; I had asked whether it costs nothing. **Happened:** as dear as against the copy of people (-10.86 ± 1.35).
- So the 10% limit guarded something real, and closing the lever was right: at 11% of the turns leaned on wrongly, about a point would go, before anybody tries to deceive us.
- A price only; nothing is decided by it and nothing reopened.
- The first run was stopped by a time limit of my own background job after 683 pairs; this is the whole match played again from its start with the same seed.

## Steps of a two-second move on our kind of machine (21:39 UTC, this machine alone)

Salamence's own count (`match/steps.sh`, its 36 recorded moves), its program at `240eefb29`, geometric means, the two with 8 bits counted twice:

| Battle network | Steps | Of `c64` today | Of `r8` with 8 bits |
|---|---|---|---|
| `c64`, 16 bits (v1.5's and v1.6's battle play) | 5,471 | 1 | 0.91 |
| `r8`, 8 bits | 5,967 and 6,054 | 1.10 | 1 |
| `c128`, 8 bits | 3,098 and 3,179 | **0.57** | **0.52** |

- **A correction to the page:** I counted v1.7's wide network at 52.0 ± 1.3 "on machines like ours". That was measured on a machine without AMX. Ours have it, so `c64` is faster here and the wide one gets 0.57 of its steps, fewer than on the ladder machine (0.62), where it had 51.1 ± 1.3. So here I expect the wide network at +1 or a little less over `c64`, not +2, and `r8` with 8 bits ahead of it.
- 8 bits give the narrow network only a tenth more steps here. Little to expect from that.

## The wide network's first course: +0.00228, clears the softer AND the old bar (read once, 22:03 UTC)

`w1` (`ea50e9aa`), 12,000 steps from `c128` on the 1.2 million games of round 8's window, helper 1, 20:37 to 21:52. Raw: `candidate/results/phase1/wide/`.

| On games neither network learned from | Games | Better than `c128` by |
|---|---|---|
| held back from the window | 30,002 | +0.00222 [0.00159, 0.00288] |
| made after the window | 120,000 | +0.00230 [0.00198, 0.00261] |
| **together, for the rule** | 150,002 | **+0.00228 [0.00202, 0.00255]** |

- **Expected:** +0.0012, odds 20% for the old bar of 0.0022 in one course. **Happened:** the old bar, just. So softening the first step wasn't needed in the end.
- **By the rule: goes on.** Three more courses of 12,000 steps on older games, then one look, 0.0022 in all over `c128`, lower end above zero; then the match at equal time.
- **Compared by eye with earlier readings** (other games, so roughly): `c64` 0, `r8` +0.0035, `c128` +0.0064, `w1` about +0.0087.
- **What it isn't:** strength. Not one game has been played by it, and the wide network gets only about half the steps on our machines. A network is judged by games.
- **Belief now:** that the taught wide network ends as our battle network: 45% (15% before).

## Decided by the manager before course 2 and before any 8-bit game (22:06 UTC)

1. **`r8` against `c128`, both 8 bits, starts now, split fixed:** machine 0 (this one) lots 1 to 20, machine 1 (helper 1) lots 1 to 20, 100 pairs each, **8,000 games**, seeds 43001 to 43020 and 43101 to 43120. Nothing is read before all are there. `python3 candidate/lab/rounds/final.py all DIR 0,1 20 100` on `N.I.games` (it calls A "new", here `r8`, and B "c64", here `c128`). Rule as written: lower end above 50, `r8` fights. Speeds of both sides are given for each machine; a difference in the ratio is a finding.
2. **The match that decides which network fights: taught wide against `r8`,** both 8 bits, one second, **16,000 games**, new seeds from 45001, one look. Lower end above 50: the wide one is kept and fights. Otherwise `r8` fights. It replaces the 16,000 against `c128`. If `r8` loses to `c128` in match 1 (upper end below 50), the opponent is `c128` instead.
3. **Which wide network plays it:** the last one if the look after course 4 passes (0.0022 in all, lower end above zero). If that fails, `w1`, which has met the stricter old bar. One of the two, no choosing by eye.
4. If the wide one wins, a Showdown check of it, same form as tonight's.
5. **Which machines:** all matches here, the strength test and, as proposed, the final test run on cloud machines of one kind: four cores with AMX and VNNI. There the wide network with 8 bits gets 0.52 of the steps of the narrow one with 8 bits. On a machine without AMX, such as the ladder's, the ratio is 0.55, close to it.

## Our network in real Showdown: SHOWN, by a hair (read once, 01:19 UTC)

`r8` against `c64` in our build, real Showdown, 2 s a move, closed sheets, development teams, helpers 2 to 8, 20:57 to 01:17. Raw: `candidate/results/phase1/show/` (40 units); `python3 candidate/match/show.py DIR`.

| | Score of `r8` | Games |
|---|---|---|
| **all, for the rule** | **51.08 ± 0.98 [50.10, 52.05]** | 8,000 |
| by memories of 50 pairs (described) | 51.08 ± 0.92 | 80 memories |
| seven machines, helpers 2 to 8 (described) | 51.3, 49.7, 51.6, 51.4, 52.2, 50.8, 50.2 | 1,200 each, the last 800 |

- **Expected:** +1.0, odds 50%. **Happened:** +1.08. By the rule: **shown in Showdown.** `r8` stays our network.
- **How thin:** the lower end is 0.10 above the bar, about 8 games of 8,000. It agrees with the simulator (+1.54 ± 0.65 at one second), which is the better reason to believe it than this interval alone. Honest size in Showdown: about one point, maybe a little more or nearly nothing.
- **What went wrong with the reading:** `show.py` refused at first, because the units don't all name the same program file. I had already printed the seven machines' scores when I looked into it. Cause: `build.sh` compiles for the machine's own processor, and helpers 3 and 6 have another one (model 207, the others asked 167). Same commit, same patch, same compiler on helpers 2, 3 and 6; both sides of a unit always use one file. So `show.py` now lets the file differ and prints it: 51.14 ± 1.17 with the one, 50.92 ± 1.77 with the other. The rule, the games and the sum are as written before.
- **Faults:** 3 of 8,000 games. Two are only a switch refused because of a trap nobody had seen. **The third is a real fault:** in unit 11, pair 71, the `c64` side answered seven times with something refused for a trap, had seven single options filled in, and once, on turn 25, gave the illegal answer `move 1`; the stand-in chose. The same program plays on our side. Without the three games' pairs 51.10 ± 0.98; with the faulty game counted as lost 51.06 ± 0.98: the result doesn't hang on them.
- **Bar 6 (no illegal move, no fallback) would have failed on this game.** The 600 games of the fault check were too few to see it. `match/again.sh` plays that pairing again with full logs on two free helpers; no score is read from it.
- Slowest move 2,441 ms, slowest preview 7,765 ms (bar: 8,000), the narrowest we've seen.
- **Belief now:** strength test passed by Jan 7: 45%, unchanged. A gain of one point needs 8,000 games to be seen half the time, and that is the size we have.

## The manager on the Showdown check, and the fault hunt (01:22 UTC)

- **Decision:** SHOWN, `r8` kept. The manager recomputed it from the 8,000 single games: the same. To be said as what it is: about one point, thin, the lower end 0.10 above the bar, and the check of the program file was changed after scores had been seen. The rule asked for the same program on both sides, which holds in every pair; leaving units out or playing them again after seeing scores would be worse.
- **From now on, for every match:** refusals are printed before any score, and it is written beforehand that program files may differ between machines but never inside a pair.
- **The fault comes first:** cause (helpers 6 and 7), repair in our build, a test that fails before and passes after, cause and repair to Salamence. Before the strength test the fault check on the final base is at least 4,000 games, not 600; games played anyway count if faults are read from every one.
- **Fault hunt on helpers 2 and 8** until about 05:45 (`match/hunt.sh`, no score kept): the unrepaired program, 2 s, full logs, closed and open sheets in turn, 100 development teams plus three more times the 24 with something that seals, traps, locks or disguises. **Expected:** the known fault again once or twice, one other kind with odds of 30%.
- **First lead, from reading the code:** no team in the faulty game traps. The other side's Farigiraf has Imprison, ours (the `c64` side) shares three of its four moves with it. Showdown refuses a sealed move with the same word as a trap. Not yet the cause of the illegal answer.
- **Preview up to 7,765 ms of 8,000:** what is spent beyond `pv=6800`, and a proposal, before the strength test.

## No v1.7: the opponent to beat is Salamence v1.6, and it already repaired our fault (01:40 UTC)

**From Salamence (01:34 UTC):** nothing from the wide network or 8-bit weights passed its rules (4,000 games each: wide 8 bits at the ladder machine's ratio 51.1 ± 1.3, narrow 8 bits there 50.2 ± 1.3, wide 8 bits against narrow by the tiles at equal time 50.4 ± 1.3; the earlier 52.0 ± 1.3 was without tiles). So no v1.7. **v1.6 (`8b0896f8a`) is the newest**, queued for the ladder; its own steps stop with the networks it has.

- **Read in its code:** v1.6 differs from our base `823bb98dc` in one place of the program, `salamence/src/main.rs`: **the illegal answer.** Salamence met it in v1.6's match (two illegal answers in 1,200 games, a Farigiraf against a Farigiraf with Imprison, `move 1`) and repaired it: when none of our choices fits what the request allows, a guessed Imprison is taken off. Its test `the_request_overrules_a_seal` holds both positions. Ours was the same picture: Farigiraf against Farigiraf with Imprison, `move 1`. **I should have looked there first;** the repair has stood in its branch since 10:49 UTC on Dec 28.
- **Our base is now v1.6** (`build/build.sh`); our patch fits line for line. Still to show: the logged positions of helpers 6 and 7 are answered legally by the new build.
- **What the Showdown check already says:** with AMX, v1.6 plays `c64` in battle and `pvnet=own` at preview, the same settings as ours. So its 51.08 ± 0.98 was, but for that rare repair, **our build against v1.6** on development teams.
- **8 bits and the wide network** stay ours to take from `240eefb29` if the running matches speak for them.
- **Belief now:** strength test passed by Jan 7: 55% with 8,000 games, 70% with 16,000 (45% before; what goes is the risk of a stronger v1.7).

## The illegal answer: cause seen in the logs, repair taken over (01:41 UTC)

Helpers 6 and 7 played pair 71 of `show11` again 80 times with the old program (`match/again.sh`, 01:20 to 01:37): **trouble in 6 of 80 pairs, an illegal answer in 2.** Raw with whole logs: `candidate/results/phase1/faults_show/`. (The two scripts were started under the same seeds; the games differ because play goes by the clock.)

- **Always the same picture:** Farigiraf against a Farigiraf that has used Imprison. Showdown hides the seal, refuses our move once, then says what is open: only Helping Hand (`move 4 -2`). Our guess at their fourth move has Helping Hand too, so our simulator holds everything sealed and answers `move 1` (Struggle).
  - A single open choice is filled in by the harness: no harm (`corrected`).
  - With an ally beside, nothing of ours fits, the request is dropped for **both** Pokémon, and the ally chose a sealed Protect: illegal answer, stand-in used. That's the fault.
- **v1.6's repair covers it:** the guessed seal comes off before anything else. Its test has a Farigiraf alone; I added the case from our log with an ally (`the_request_overrules_a_seal_beside_an_ally`, in `build/garchomp.patch`).
- **Still to show, on helpers 6 and 7:** both tests pass, both fail with the repair taken out (`build/prove.sh`), and the same 80 pairs give no illegal answer and nothing filled in. Then the two join the hunt with the repaired build, while helpers 2 and 8 go on with the old one.
- **Expected:** all of it, 90%.
- A clean-up command of mine ran beside the 8-bit match here from 01:36 to 01:40 (disk and some processor, lot 12). Both sides had it alike.

## Why a preview took 7,765 ms: the program's start is counted in (01:42 UTC)

Counted in the 16,000 previews of the Showdown check, all with `pv=6800`: median 6,834 ms, 99% under 6,943, 99.9% under 7,041; 35 over 7,000, 4 over 7,200, 2 over 7,500.

- **The 25 slowest were all in the first game of a freshly started program,** which reads its networks inside that preview. The four over 7,200 ms are one moment: the very first game of helper 2, both programs starting together on a machine that had just built them.
- **Proposal, costs no strength:** start each engine and let it answer once before the first game's clock runs, in the match runner for the strength test and the final test and in whatever plays on the ladder. `pv=6800` stays.
- **If the runner can't be changed:** `pv=6000` would leave room for a start like that one (+965 ms), at 12% less time for every preview.

## The strength test: rule set by the manager before any game, and where the next point could come from (01:44 UTC)

**The strength test (manager, 01:42 UTC; replaces 8,000 games around Jan 5):**
- **16,000 games** in real Showdown, 2 s a move, **8,000 closed and 8,000 open sheets, one verdict over all**, the halves described. One look, no peek at half time. Passed: lower end of the 95% interval above 50. A second try at 99%.
- **Opponent:** Salamence `8b0896f8a` (v1.6: v1.5's play with its repairs) with its best settings for our machines: `c64` in battle, `pvnet=own`, not the ladder machine's `pvgrid`. A newer Salamence that passes its tests before our first game takes its place; after the first game none does.
- **Starts when:** the 16,000-game match has picked the network; the build is final (base, 8 bits or not, repair); 4,000 games of exactly that build, both sheet kinds, without an illegal answer or stand-in; rule, seeds, teams and settings committed. If the wide network wins, its own Showdown check comes first.
- **Written beforehand:** program files may differ between machines, never inside a pair; refusals are printed before any score.
- **Teams:** the final test's are set aside first, then the first try's, then the second's. Not Salamence's final3.

**Fresh teams, counted again** (`lab/fresh.py`, stores of v1.6 with final3, ladder up to today): **171 new sixes since Dec 24** (43, 6, 30, 27, 65 a day). Three sets of 57 today; about 30 more a day, so around 250 on Dec 31. Proposed on the start day: 100 for the final test, then half of the rest for each try, about 75 and 75. The final's set is topped up at the freeze.

**How many games the edge we have needs** (each sheet kind must pass by itself in bar 1; ± 0.98 at 8,000 games):

| True edge | 2,000 a kind: both pass | 8,000 | 13,000 | 20,000 |
|---|---|---|---|---|
| 0.8 | 2% | 13% | 28% | 51% |
| 1.1 | 4% | 35% | 64% | 88% |
| 1.5 | 10% | 72% | 94% | 99% |
| 2 | 27% | 96% | 100% | 100% |

**Proposal for the final test: 20,000 games a sheet kind against Salamence,** 40,000 together, 143 machine-hours, 18 hours on eight machines. It buys certainty, not strength. The owner decides about the final test.

**The two best levers if the wide network doesn't win in battle.** Both use what it has learned without paying for its slowness:
1. **It teaches the small one.** `r8` learns 12,000 steps from the games as before, but half its target is what the taught wide network says of the position. (Today's target is what the small network's own searches said in that game from there on, each later one counting a quarter less, then the result. So the small one mostly learns from itself.) *Why:* the wide one took 0.0023 out of games from which `r8` took nothing more in rounds 7 and 8. *Reachable:* half the gap of about 0.005, that is 0.0025 or about one point. *Cost:* two courses side by side, with and without the teacher, 2 hours on two helpers; then a match of 16,000 games, 48 machine-hours. *Likeliest failure:* the small network is simply full. *Outside:* Stockfish 14 learned from billions of positions judged by the much larger Leela network; how much of its gain came from that isn't given. *Odds:* 35% the reading, 20% the match.
2. **It sits at the preview.** There time isn't short: `c128` already chooses our four and leads. `w4` would take its place, `r8` fights on. *Why:* v1.5 had 53.4 ± 1.5 against v1.4 with the wide preview and 51.1 ± 1.5 without. *Reachable:* +0.5, at most +1. *Cost:* no training; 16,000 games with own previews, about 50 machine-hours. *Likeliest failure:* its courses taught it battles, not first positions; Salamence's networks taught for the preview alone all failed. *Odds:* 20%.
- They add up if both hold. Neither needs the other. More rounds of fresh games are third: rounds 7 and 8 brought nothing.

**The ladder machine (no AMX):** plan owed before the final test goes to the owner; not tonight.

## The repair is proven by the tests (01:45 UTC)

Helper 6, our build on v1.6 (`1f00ae0e` on its processor), `build/prove.sh`: with the repair all three tests pass; with the repair taken out **both tests for sealed moves fail** (alone, and with an ally beside) and the one for a wrong lock still passes. Salamence's session also put our position to its finished builds, 12 answers each: v1.6 legal every time, `823bb98dc` and v1.4 illegal. Still running: the same 80 pairs in Showdown with the repaired build (helpers 6 and 7).

## The taught wide network as a teacher: rule, before its first step (01:46 UTC)

**Approved by the manager** (01:46 UTC) with additions, all below. Tool: `lab/rounds/pupil.sh` (training), `lab/rounds/look.py` (reading), `--teacher` in `lab/swarm/apart.py`.

- **Two courses,** 12,000 steps each, both from `r8` (`dcc70495`), same shards, order, dice and learning rate: **`p1`**, whose value target is one half the games' own and one half what the teacher says of the position; **`p0`**, the twin, the games' own alone. One half is the only share tried. The policy is taught by the games in both.
- **Teacher:** `w4`, if it passes its look after course 4. If it fails, the manager decides anew; `w1` is not the teacher by default.
- **One change from my proposal:** both courses on **helper 6**, one after the other (about 2 hours), not on helpers 3 and 4. The twins must learn from the same games, so they need one machine; and helper 6's games are the ones the teacher has not learned from. Helpers 3 and 4 are then free for the big match. The names of the shards are committed before the first step.
- **Reading, once,** on helper 1, with the usual target (who won), by games none of the four has learned from. Checked against the lists: **(b)** the 12 shards at places 507 to 518 of helper 1's `have.txt` came after the last training window (387 to 506) of `r8` and `w1`; `course.sh` and `pupil.sh` leave out every shard number from place 387 on. **(a)** the twentieth of the shards at 447 to 506, held back by the same rule in every training. 150,000 games.
- **Goes to its match** (16,000 games at one second against `r8`, lower end above 50): `p1` better than `r8` by **0.0022 or more** and better than `p0`, both lower ends above zero.
- **0.0012 to 0.0022,** both lower ends above zero: one more course and the last look, 0.0022 in all. **Below, or not clear of the twin: closed.** If `p0` comes out ahead, closed as well; `p0` is no new candidate.
- **Expected:** `p1` +0.0015, `p0` +0.0003. **Odds:** the reading 35%, the match as well 20%. The manager: both steps 1 in 6, the preview match below 1 in 5; both together most likely add nothing. I agree with that.
- **Not tried yet:** a run in miniature comes here once the 8-bit match has ended.

**The wide network at preview: rule** (approved, 01:46 UTC). `w4` against `c128` choosing our four and leads, the network that won the big match fighting on both sides; 16,000 games with own previews, new seeds, one look, lower end above 50. After the big match.

**Order from about 06:00:** (1) 16,000 games for the battle network; (2) the preview match; (3) the pupil's match, if its reading passes; (4) final build, 4,000 clean games; (5) strength test. Each kept piece goes in before the next match. No new lever in front of the strength test after that; a piece that slips past Jan 2 is left out.

**Slow previews:** both engines are warmed up before the first clock runs, on an invented position, never on the game's own teams, alike for both sides; on the ladder and in the final test too. `pv=6800` stays.

**The pupil's shards** (helper 6's own, names from its folder, 01:47 UTC): of its 168, 148 stand clear of place 387 on (earlier I had written 144); the newest 120 of those, `9029` to `9168` with gaps, are `results/phase1/wide/shards.pupil.txt`, 1.2 million games. The script picks them by the same rule and must come to the same list. The three courses of the teacher use helpers 3, 4 and 5's own shards and the first one helper 1's, so the teacher has learned from none of these except where a shard also went to helper 1's last window, and those are left out.

## The same 80 pairs with the repaired build: clean (02:00 UTC)

Helpers 6 and 7, `show11` pair 71, 40 pairs each, build on v1.6. Raw: `results/phase1/faults_show/again.g1.*`.

| | Old program | Repaired |
|---|---|---|
| illegal answer, stand-in used | 2 pairs of 80 | **0** |
| choice filled in by the harness | 6 | **0** |
| only a refusal Showdown can't announce beforehand | 0 more | 3 pairs, 17 refusals, each answered legally at the second asking |

- **Expected:** clean, 90%. **Happened:** clean. Together with the tests that fail without the repair the case is **closed**.
- What stays: against a hidden seal our first answer can be refused once a turn. That is Showdown's way of hiding it and no fault, but the turn then takes two thinking times, up to about 4 s.
- Helpers 6 and 7 hunt with the repaired build now, 2 and 8 with the old one. Nothing in the first 160 games.

## A refused answer must not cost two thinking times (02:01 UTC)

**The manager (02:00 UTC):** the fault is closed, the time isn't: bar 6 asks for a move in 1 to 3 s, and a refusal over something hidden costs about 4. Both askings together must stay under 3 s, alike for both sides; the 4,000-game check counts the whole time of a turn, not of an answer.

- **Built, not tried:** `again=MS` in the harness (`build/garchomp.patch`), to be set to **700**: 2.1 s for the first answer and about 0.75 for the second. Off by default. A second refusal in the same turn would go over 3 s; I expect that to be very rare; the check will show it.
- **For both sides:** in the strength test Salamence's program (`8b0896f8a`, untouched) plays through the same harness files as ours. They differ from its own only by this setting.
- `match/pairs.js` now adds up the time of refused and repeated answers in `slow`. `match.js`, used until today, didn't: the slowest moves reported so far are single answers.
- The next build is called `g2`; the hunt that is running uses `g1` or the old one and stays as it is.

## Where a gain larger than one point could come from (02:05 UTC; written, nothing tested)

The page the manager asked for is [`LARGER_GAINS.md`](LARGER_GAINS.md). It is written before the 8-bit match of `r8` against `c128` is read; that result may change its second row, and any change will be marked.

- **A correction to my own idea.** I had the faster wide network at 2 to 3 points. Our records don't carry that: the +2.4 was measured at 48 steps a move, four times the time was worth about 0.35 points above one second, and Salamence's code notes that byte tiles were slower than the present way. I now say +0.5, and 1 in 6 for more than one point.
- **First on the list:** rounds of practice games played by the taught wide network. 1 in 4 for more than one point.

## The final build is put together, and tried on helper 3 (02:26 UTC; rule before the trial)

- Course 2 ended at 02:23, `w2` = `f9a696f5`; helper 4 teaches `w3` since 02:24. Its loss is not looked at: one look after course 4.
- **The build `g2`** (`build/garchomp.patch`): v1.6, the shorter time for asking again, the test beside an ally, and Salamence's 8-bit weights, its two files unchanged. `reply=1` is out, since that lever failed. So the build is the same whichever network wins; only the network file and `w8=1` are given from outside.
- **8 bits:** whichever network wins the big match fights with 8 bits, because that is how both play that match. For the narrow one this is a tenth more steps and nothing shown in games (50.2 ± 1.3 at Salamence).
- **`match/pairs.sh`** plays the clean games, the wide network's Showdown check and the strength test through `match/pairs.js`: a warm-up before the first preview, closed and open sheets in turn, the whole turn's time counted.
- **Trial on helper 3** (job `try`, 2 units of 20 pairs, 80 games): our side with `r8` and 8 bits, the other side v1.6 built without the patch. **Passes if** both programs build and pass their tests, all 80 games end, nothing illegal and nothing filled in, no turn over 3 s in all, no preview over 7.5 s. **No score is read from it, ever:** it is the strength test's pairing. Expected: a slip in the script, as in most first tries.

## The Showdown runner's trial: passed at the first try (read 02:46 UTC)

- **Happened** (helper 3, 02:27 to 02:45, raw `results/phase1/runner/`): both programs built and passed their tests (`81fa7564` ours, `3ffd7025` plain v1.6), 80 games ended, nothing illegal, nothing filled in, slowest whole turn 2,187 ms, slowest preview 6,879 ms. Expected was a slip; there was none. No score was read or sent.
- The warm-up takes 9 seconds each time the programs are started. The first real preview is no longer the slow one.
- **Next trial, on the same machine:** the teacher scripts in miniature (`lab/rounds/pupil_try.sh`: 100 steps, 3 shards, `w1` as teacher because its loss is known already, a stand-in hub). It passes if `pupil.sh` and `look.py` run to the end and the teacher makes a difference to the weights. Its losses mean nothing and decide nothing.

## The teacher scripts run; the clean games start with the small network (02:48 UTC)

- **Miniature trial passed** (helper 3, 02:46 to 02:47): both courses and the reading ran to the end, and the teacher changes the weights. Two real courses should take about 70 minutes together with unpacking, not 2 to 3 hours. The losses it printed decide nothing: a hundred steps, and part of the games had been learned from.
- **Helper 3 plays the first clean games now** (`match/pairs.sh`, job `cleanr`, units 1 to 5 of 40, 100 games each): the final build with `r8` and 8 bits against itself, development teams, closed and open in turn, 2 s. Both sides are the same, so there is no score in it.
- **Rule, as the manager set it:** 4,000 games without an illegal answer, a filled-in one, a timeout or a crash, no whole turn over 3 s; previews under 8 s. **They count only if `r8` is the network that fights.** If the wide one wins the big match, its 4,000 start from zero (these then only tell about the program). A fault found stops the count: cause and repair first, then from zero.
- **Expected:** clean. A fault as rare as 1 in 1,000 games would show in 4,000 with 98%; one in 10,000 only with 33%.

## The big match, split (03:43 UTC, before `w4` exists and before any score of the running match is known)

- `w3` = `d373237c` done at 03:40; `w4` is being taught on helper 5.
- **Who plays:** if `w4` passes its look (0.0022 over `c128` in all, lower end above zero), `w4` against `r8`; if not, `w1` against `r8`. Both 8 bits, one second, same fours and leads. Should `r8` lose to `c128` in the match now running (upper end under 50), `c128` takes `r8`'s place, as decided on Dec 28.
- **16,000 games:** machines 0 (the builder's), 1, 2, 3, 4, 5, 7, 8, ten lots of 100 pairs each, seeds 45000 + 100 N + lot. `bash candidate/lab/rounds/eight.sh W BRANCH N WIDE:SHA r8.bin:dcc70495 10 45000`. About 3 h 10. Helper 6 teaches meanwhile.
- **One look when all 80 lots are there:** `python3 candidate/lab/rounds/final.py all DIR 0,1,2,3,4,5,7,8 10 100` ("new" is the wide one). Lower end above 50: the wide one fights; otherwise `r8`.
- **Expected:** 50.3, from 49.0 to 51.8. The wide one shown better: 25%. I'm lower than on Dec 28 (45%), because extra steps and a better judge both count for less at this depth than I assumed ([`LARGER_GAINS.md`](LARGER_GAINS.md)).
- **For the preview match** `eight.sh` can now let each side choose its own four and leads with a named network (`PVA`, `PVB`), 6.8 s each, with our real settings on both sides. It has not run yet; a small trial comes first.

## `r8` against Salamence's wide network: not shown, 50.50 ± 0.92 (read once, 04:29 UTC)

- **Happened:** `r8` won 4,040 of 8,000 games against `c128`, both 8 bits, one second a move, same fours and leads: **50.50 ± 0.92 [49.58, 51.42]. Not above 50: missed.** Machine 0 49.9 ± 1.3, machine 1 51.1 ± 1.3. Counted a second time from the raw pairs: 720 pairs won, 2,600 split, 680 lost. Raw: `candidate/results/phase1/eight/`, read with `python3 candidate/lab/rounds/final.py all candidate/results/phase1/eight 0,1 20 100` ("c64" in its output is `c128` here).
- **Expected:** 25% that it would be shown better. I leaned to `r8` slightly, and that is all there is.
- **What it means:** our small network and Salamence's wide one are about equal at equal time. **By the rule nothing changes:** `r8` didn't lose (upper end 51.42), so it stays the one the taught wide network has to beat.
- Speed, both machines alike: a position costs 10.9 µs with `r8` and 29 to 31 µs with `c128`; `c128` gets about 0.52 of the steps.
- It fits [`LARGER_GAINS.md`](LARGER_GAINS.md): `c128` judges better by 0.0029, worth about 1.3 points at 48 steps, and with half the steps at one second it comes out level. The taught wide one judges better still by 0.0023 and more, so by the same yardstick it should end between 50 and 51.5 against `r8`. My forecast of 50.3 stays.

## Practice games by the taught wide network: plan and rule, nothing started (04:42 UTC)

- The manager (04:30): the 8-bit result recomputed and confirmed; 8 bits for whichever network fights agreed; the big match's split agreed. Of the ideas in `LARGER_GAINS.md` only the first, and only with games **played by the wide network**; rounds with the small one stay closed.
- Plan, rule and odds: [`WIDE_ROUNDS.md`](WIDE_ROUNDS.md). Two rounds at most, then one match at one second. I give it 1 in 7.
- Measured here with a copy of Salamence's game maker at `240eefb29`, four at once, the settings of our rounds: `w1` 105,000 games an hour with 16 bits, 101,000 with 8; `r8` 142,000 and 194,000.
- The match script's own previews work: 4 games, no error (their score means nothing).
- Clean games of `g2` with `r8` so far: units 1 to 7, 700 games, no fault, slowest turn 2,347 ms, slowest preview 6,963 ms.

## The taught wide network passed its look: +0.00366 (read once, 05:01 UTC); the big match starts

`w4` (`6d5bda3a`) after four courses of 12,000 steps, 4.8 million games in all, against `c128`, on 150,002 games neither learned from (helper 1, `wide.py`, raw `results/phase1/wide/loss.w4.txt`, training logs beside it):

| Games | Number | Better than `c128` by |
|---|---|---|
| held back from the window | 30,002 | +0.00343 [0.00274, 0.00416] |
| made after the window | 120,000 | +0.00372 [0.00338, 0.00407] |
| **together, for the rule** | 150,002 | **+0.00366 [0.00337, 0.00396]** |

- **Rule:** 0.0022 in all, lower end above zero. **Passed.** Expected: 85% that it passes. Three more courses added 0.0014 to the first one's 0.0023, less each time than the first.
- **What it isn't:** strength. By our yardstick it is worth about 1.6 points over `c128` at equal steps; `c128` and `r8` were level at equal time (50.5 for `r8`).
- **The big match starts:** `w4.bin:6d5bda3a` against `r8.bin:dcc70495` by the split and rule of 03:43. Machines 0, 1, 3, 4, 5 now; 2, 7, 8 when their fault hunt ends (about 05:45). One look when all 80 lots are there.
- **Now expected:** 50.7, from 49.3 to 52.0; the wide one shown better: 40%. This is written after its look and before any game.
- **The teacher lever starts** on helper 6 after its hunt, as approved: `pupil.sh /root/swarm claude/garchomp-helper-6 claude/garchomp-helper-5/w4.bin claude/garchomp-helper-1/r8.bin`. Rule of Dec 29, unchanged. Odds: 1 in 6.

## Fault hunt, in between: the known fault once more, in the old program (05:06 UTC)

- **I had missed it, the manager found it.** I read only each helper's latest line and said there were no new faults. Helper 2, unit 9 (the program before the repair, closed sheets) had one game with 3 refused and 3 filled-in choices. From now on every unit's line is read.
- **Confirmed from its log** (pair 15, first game): the opposing Farigiraf uses Imprison, which seals three of our Farigiraf's moves; only Helping Hand is open, and the old program takes that one for sealed too and answers `move 1`. The harness filled in the one allowed move, so nothing illegal went out. It is the case that v1.6's repair and our own test beside an ally cover. **Nothing new.**
- The machines with the repaired program (helpers 6 and 7) have no filled-in or illegal choice so far.

## The fault hunt is over: 4,160 games, only the known fault (read 05:40 UTC)

`match/hunt.sh`, real Showdown, 2 s a move, 52 units of 80 games without a score; about half of all teams hold something that seals, traps, locks or disguises. Raw: `results/phase1/hunt/`, read with `python3 candidate/results/phase1/hunt/read.py`.

| Program | Games | Illegal | Filled in | Hidden refusals only | Slowest turn of a game, 99.9% / most | Its slowest preview, 99.9% / most |
|---|---|---|---|---|---|---|
| before the repair (helpers 2, 8) | 2,240 | 0 | 1 game, 3 choices: the sealed-move case | 0 | 2,237 / 2,316 ms | 7,049 / 7,520 ms |
| repaired (helpers 6, 7) | 1,920 | 0 | 0 | 1 game | 2,297 / 2,367 ms | 7,005 / 7,025 ms |

- **Expected:** the known fault once or twice in the old program, another kind with odds of 30%. **Happened:** the known one once, no other.
- **What it can't rule out:** with no fault in the repaired program's 1,920 games, a fault as rare as 1 in 640 games is still possible (95%). The 4,000 clean games bring that to 1 in 1,300.
- The big match: helpers 2, 7, 8 joined between 05:37 and 05:40.

## Both courses of the teacher lever are done; the preview match gets its split (written 07:29 UTC, before any score of the big match is read)

- **Taught:** `p1` = `9c5ffea7` (teacher `w4`), `p0` = `1c90dc37` (no teacher), helper 6, 05:39 to 07:27, 12,000 steps each from `r8`. The 120 shards it used are the ones committed before the first step. Nobody has looked at their losses.
- **The one reading** runs on helper 1 as soon as its ten lots of the big match are in (about 08:20): `lab/rounds/look_pupil.sh`, places 507 on and the twentieth held back from 447 to 506. Rule unchanged.
- **The preview match:** `w4` (`6d5bda3a`, "new") against `c128` (`aff47bdc`) choosing our four and leads, 6.8 s each, our real settings on both sides, 8 bits, one second a move; the big match's winner fights on both sides. **Nine machines, 0 to 8, nine lots of 100 pairs each: 81 lots, 16,200 games** (200 more than the approved 16,000, so that every machine has equally many). Seeds 47000 + 100 N + lot. One look when all 81 lots are there, `final.py all DIR 0,1,2,3,4,5,6,7,8 9 100`. **Lower end above 50: `w4` chooses at preview; otherwise `c128` stays.** Expected +0.3 points; odds 1 in 6.
- **The pupil's match,** if its reading passes: same form at one second with the same fours and leads, seeds 49000 + 100 N + lot, against the network that then fights in our build, 80 lots.
- **Helper 6 meanwhile:** clean games of the final build with `r8`, units 10 to 13. They count only if `r8` wins the big match.

## The team draw works; fewer usable teams than counted (08:16 UTC)

- `lab/fresh.py ROOT CACHE 2026-12-24 draw:OUT:100` (ROOT: v1.6's stores; tried, not the real draw): **191 new sixes since Dec 24, of which Showdown rejects 21** for typing slips in the lists (an item or move that doesn't exist, two Life Orbs). **170 usable today,** 87 of the 191 from Dec 28 alone. My earlier counts (171, about 250 by Dec 31) were before this check, so about a ninth too high.
- Order by a hash of the six, so nobody chooses: the first 100 that pass are the final test's, the rest go by turns to the two tries of the strength test. The same call twice gives the same files.
- **Drawn today: 100, 35 and 35.** The plan said about 75 a try. The real draw happens once, on the start day; the manager hears the counts first.
- While the last lots of the big match play, helpers 3, 4 and 5 play clean games with `r8`, units 14 to 19; helper 6 plays 10 to 13, no fault in 10 and 11. They count only if `r8` wins.
- `match/pairs.py` reads a match of the Showdown runner; tried on the clean games of units 1 to 4, where both sides are the same (48.25 ± 3.95, means nothing).

## The wide network as a teacher: closed (+0.00023, needed 0.0022; read once, 08:21 UTC)

On 150,002 games none of the four learned from (helper 1, `lab/rounds/look_pupil.sh`; raw `results/phase1/wide/loss.p1.txt`, training logs beside it):

| Network | Better than `r8` by |
|---|---|
| **`p1`, taught by `w4`** | **+0.00023 [0.00009, 0.00037]** |
| `p0`, its twin without a teacher | +0.00009 [-0.00006, 0.00022] |
| `w4`, the teacher itself | +0.00604 [0.00570, 0.00638] |

- **Rule:** 0.0022 to go to its match, 0.0012 for one more course, below that closed. **Closed, no second course.** The twelfth failed lever.
- **Expected** +0.0015 (35% that the reading passes). **Happened:** the teacher did something (`p1` ahead of its twin by 0.00015 [0.00007, 0.00022]), but that is about a tenth of a point by our yardstick, and it passed on 4% of what it knows better.
- **What it says:** the small network is full, as feared under "likeliest failure". Rounds 7 and 8 said the same with games, this says it with a better teacher. A larger gain from networks needs a larger network that is fast enough; that is what the big match measures now.
- **Not said:** that no other way of teaching works (another share, longer courses, from an empty start). None is tried before the strength test.
- **Count: 12 levers failed, 1 kept.** What is left before the strength test: the big match and the preview match.

## Which teams for which try: the manager's change, agreed (08:21 UTC, before any real draw)

- **On the start day:** the first 100 by the hash order for the final test, **all the others for the first try** of the strength test (70 if it were today).
- **The second try,** if there is one, gets only sixes that turn up after that day. Everything drawn before counts as known then (`drawn:FILE`), so no team comes twice. Fewer than 50 new ones when it is due: decided then, with the number.
- **The final test's set stays locked** and is never used for a try.
- Checked: a second draw right after the first finds no usable team left; what remains are the 21 lists that Showdown rejects.

## The big match: the wide network is not shown better, 50.35 ± 0.65 (read once, 08:52 UTC); `r8` fights

`w4` (`6d5bda3a`, wide, taught by 4.8 million games) against `r8` (`dcc70495`), both 8 bits, one second a move, same fours and leads, 16,000 games on eight machines. `python3 candidate/lab/rounds/final.py all candidate/results/phase1/big 0,1,2,3,4,5,7,8 10 100`; raw games and speeds in that folder.

- **50.35 ± 0.65 [49.70, 51.00]: MISSED** (needed: lower end above 50). **By the rule `r8` fights** in the final build, with 8 bits.
- **Expected:** 50.7, shown with odds of 40%. It is within what was expected and on the lower side.
- **By machine:** 51.2, 48.9, 50.5, 49.9, 48.5, 52.5, 51.3, 49.9 (each ± 1.8 to 1.9). They spread somewhat more than chance alone usually gives (about 1 in 20); nothing is built on that.
- **What it says:** the wide one judges positions clearly better (0.0060 of loss) and pays for nearly all of it with half the search steps. Against `c128` untaught `r8` had 50.50 ± 0.92; its four courses brought the wide one about 0.9 points at one second, as the yardstick said, not more.
- **`WIDE_ROUNDS.md`:** its condition (50.0 or more here) is met; it waits for the manager's word.
- **Clean games with `r8` count from now on** (units 1 to 9 and those under way), as long as `c128` stays at preview.
- **The preview match starts now** by the split of this morning: `r8` on both sides, `w4` against `c128` choosing four and leads. Machines 0, 1, 2, 7, 8 at once; 3, 4, 5, 6 when their clean games end. About 7 hours.
- **Teams for the first try** (manager, 08:21): at least 70; if there are fewer on the start day, ask before drawing.

## The manager's word on what comes next (08:55 UTC)

- **The big match recomputed by the manager from all 16,000 lines:** same numbers. `r8` fights. No more games for this pair.
- **[`WIDE_ROUNDS.md`](WIDE_ROUNDS.md): yes,** after the preview match, the clean games and the first try, in that order. Rule of 04:42 unchanged: at most two rounds, 50.5 after the first, lower end above 50.5 after the second, then 16,000 games at one second against the network in our build. Whatever the first try says. Over by **Jan 4** or closed as not finished in time. Rule, seeds and shards committed before the first step.
- **The strength test** starts as soon as its conditions are there, tonight if they are. Its rule file is drafted: [`STRENGTH_TEST.md`](STRENGTH_TEST.md); runner job `strength1`. The reader prints refusals before any score. Before the first game the manager gets the build's commit, networks, settings, team counts, seeds, split and command, and says go.
- **Checked:** build, runner, warm-up and second asking are unchanged since the clean games began (02:48), so units 1 to 19 stand if `c128` stays at preview.

### 10:18 UTC: the strength test's reader and runner made stricter (manager's four points)

No game was played for this. `pairs.py` now refuses a match that isn't the one in the rule (networks, settings, teams, time, pairs, runner, two different programs), not only one whose units differ. The runner writes down every start of a game (`begun.*.jsonl`), so a pair played again after a stop can't vanish. An engine that crashes was never lost: its game goes on and the crash counts. The verdict stays by pairs; an interval by memories that reaches 50 is told in the same sentence.

Tested without engines, to leave the running match alone: a stand-in that dies in one answer and one that is killed (both pairs listed and played again); 80 invented units read right; seven wrong matches (network, settings, same program, teams, time, runner, teams not drawn) all refused before any number was printed. The manager's list named the shorter second asking as part of our lead: both sides have it, so it isn't.

Clean units 1 to 19 were played with the runner before this change; the engine is the same. From unit 20 on the clean games use the new one. In units 1 to 5 each runner warmed up once, so nothing was begun again there; the others will be counted the same way when they are collected.

## The preview match: MISSED, Salamence's own network keeps choosing (read once, 13:31 UTC)

All 81 lots there, 16,200 games, one second a move, `r8` with 8 bits fighting on both sides; `w4` against `c128` choosing four and leads.

- **50.43 ± 0.69 [49.74, 51.12].** Rule: lower end above 50. **Missed: `c128` (`aff47bdc`) stays at preview.** Not shown, in either direction; it is about what I expected (+0.3, odds 1 in 6).
- By machine (0 to 8): 49.9, 50.1, 49.3, 51.4, 49.1, 51.9, 51.2, 50.2, 50.6, each ± 2.0 to 2.1. Milliseconds a turn 1123 and 1122 (the reader calls the second side "c64"; here it is `r8` with `c128` at preview).
- Raw files and `verdict.txt`: `results/phase1/preview/`. Command: `python3 candidate/lab/rounds/final.py all candidate/results/phase1/preview 0,1,2,3,4,5,6,7,8 9 100`.
- **So the wide network taught by four courses, `w4`, is in no part of the final build:** missed in battle (50.35 ± 0.65), missed as a teacher, missed at preview. I count it as the 13th failed lever. It can still make training games ([`WIDE_ROUNDS.md`](WIDE_ROUNDS.md)).
- **The final build is fixed:** `g2`, `r8` in battle with 8 bits, `c128` at preview. Clean units 1 to 19 count. Units 20 to 40 started at 13:30: helper 3: 20 to 22, 4: 23 to 25, 5: 26 to 28, 6: 29 to 31, 1: 32 and 33, 2: 34 and 35, 7: 36 and 37, 8: 38 and 39, here: 40.
- Machine 0's program file is a third one from the same source, `2b208792` (plain v1.6: `229d9cb6`). It goes into `pairs.py`'s list once unit 40 is clean, like those of helpers 1, 2, 7 and 8.

### 14:03 UTC: teams drawn, once, for the final test and the strength test's first try

- **Command** (13:53 UTC): `fresh.py ROOT NEWCACHE 2026-12-24 draw:OUT:100`, with v1.6's stores, the ladder's games of today (`cf6b7cbd3`) and an empty download folder, so that no half-finished event of yesterday stayed in. 25 events since Dec 24, 1,190 full teams, 196 new sixes, 21 rejected by Showdown, 175 usable.
- **Final test: 100**, set aside first, in hash order; sha256 `f781c77b46fae4e9361f2d1cfe0abd7d212da9b1ab7115939b19fb541df81ee1`. The teams are not in the repository and nobody plays them before the final test.
- **First try: the other 75**, `match/teams/try1.txt`, sha256 `eaba6b1fcb7fce2c8d16221b9b6556a34b9e83dc83dcbc1a1442a9756ab2e416`. No six in both parts, none among the development teams.
- **Can both programs play them?** Each side against itself, 0.1 s a move, on this machine: our build 240 games closed and 240 open, Salamence v1.6 the same, 960 games in all: every one of the 75 teams played by both, 0 faults. A program against itself says nothing about strength, and only faults were read. My first scan of Salamence stopped at the warm-up: my script had overwritten a variable and gave it a folder as a setting; the real runner isn't touched by that. Nothing was changed because of these games.
- Clean games so far today: units 20, 23, 26, 29, 32, 34, 36, 38 and 40 without a fault.

### 14:08 UTC: the draw can be repeated and proven

The 100 reserved teams stand outside the repository (this machine, and a copy with the owner since 14:04). So that losing them would lose nothing, `match/teams/draw1.json` records the draw: the 25 events with a hash of each one's lists, the commits of the tool, of the team stores and of the ladder's games, and both sha256. `fresh.py` got `same:FILE` for repeating a recorded draw; it names any event whose lists have changed since. Tried at 14:07 with everything downloaded again: both files byte for byte the same.

### 14:39 UTC: 4,100 clean games of the final build, no fault

`g2` with `r8` (8 bits) and `c128` at preview against itself in real Showdown, 2 s a move, development teams: units 1 to 41, 2,100 games closed, 2,000 open, 86,963 moves. **No illegal answer, stand-in, crash, timeout or refusal; slowest move 2,444 ms, slowest preview 6,980 ms; no pair begun again.** Each of the three program files (`81fa7564`, `74a63fb6`, `2b208792`) played both sheet kinds. Units 1 to 19 with the runner before 10:18, 20 to 41 with today's. For units 1 to 19 starts weren't recorded; each of their runners warmed up exactly once, so none was started again. Unit 41 was added because machine 0's file had only an open unit. Raw: `results/phase1/clean/`; `python3 candidate/match/clean.py candidate/results/phase1/clean cleanr 41`.

No fault in 4,100 games still allows about 1 in 1,400 games at worst (95%).

## The strength test's first try has started (14:41 UTC)

The manager checked the package itself (all 41 clean units, teams, runner, patch, settings against Salamence's own state page, networks) and said go at 14:40. Commit `0afe0c6af` on all nine machines; rule, seeds, split and the one look: [`STRENGTH_TEST.md`](STRENGTH_TEST.md). 16,000 games, until about 21:30. My forecast before the first game: 65% that it passes, most likely score between 50.5 and 51.5.

### 14:44 UTC: the check at the ladder machine's number of steps, rule set, nothing played

Approved by the manager at 14:43. Rule, seeds, command and order: [`LADDER_MACHINE.md`](LADDER_MACHINE.md). 16,200 simulator games by fixed steps, our build (1,822 steps, 30 preview searches) against v1.6 as the ladder plays it (1,623 and 45). Expected: +1 to +1.5; odds 75%. `lab/rounds/slow.sh` is written; it couldn't be tried yet, because nothing may compute beside the strength test.

### 15:27 UTC: first fault in the strength test (unit 46, open sheets, our side); the match goes on

- **What:** pair 77, second game, turn 10. Our Dragapult, locked into Draco Meteor by its item, had no use of it left, so its only legal action was Struggle. The engine answered `move 1 1` (Draco Meteor at a target); a Struggle takes no target, so the harness put in the one legal option, `move 1`. Count: `corrected: 1`. Nothing illegal reached Showdown, no stand-in chose, the game went as it had to: there was no other choice.
- **Likely cause:** the engine didn't know the move was used up. Seven uses, one of them at a Sneasler with Pressure, which costs two: eight in all. Not yet proven. The answer comes from code we share with Salamence v1.6, not from the network or the 8 bits, so the other side can do the same.
- **By the rule** it counts as a fault: reported with the result, then cause, repair and new clean games. Read from `faults.json` and the error log only; nobody has opened a games file.

### 15:29 UTC: cause of the Struggle fault found on paper, repair written, nothing compiled

[`../repair/README.md`](../repair/README.md). When Struggle is all that's left, Showdown's request gives no numbers, and our own count of a move's uses leaves out what a foe's Pressure takes. The repair is reached only where the engine finds no choice that fits the request. The harder version (a wrong count while other moves are left) can't happen to our Pokémon on the field, but can to our bench and to theirs; it only matters once a move is empty or nearly so. The manager's conditions for letting the strength test count for the repaired build were set at 15:27, before anybody knows a score.

### 16:09 UTC: second fault in the strength test (unit 74, open sheets, Salamence's side); the match goes on

- **What:** pair 17, first game, turn 10. Salamence's Tinkaton stood under Encore on Gigaton Hammer after a turn of Struggle; the Hammer was its only choice, the engine answered Struggle. An illegal answer, and the stand-in chose (`illegal: 1`, `fallbacks: 1`). There was only that one move, with three targets; the stand-in took the foe.
- **Cause, on paper:** the shared code takes the encored move for the last one used, and Gigaton Hammer can't be used twice in a row. Ours has it as well. Repair and test written beside the first one, nothing compiled: [`../repair/README.md`](../repair/README.md).
- **Also:** unit 11, one choice refused for something Showdown had hidden (no fault), slowest turn 2,747 ms with the second asking.
- **What I saw that I would rather not have:** the log of this one game shows its last turn, so I could tell how it was going. One game of 16,000; no score, no other game. From now on the logs of faults are read only up to the turn before the fault.
- So far 3,400 of 16,000 games, 2 faults, one on each side.

### 16:12 UTC: the manager's ruling on the second repair (16:16, before any score); patch changed

- **Covered, not as first written.** Condition 1 now reads: the repaired program may act differently only in turns where the old one found no choice that fits the request (it says "odd"). My second repair sat inside `relock`, which also runs in turns the old program mends well by itself. It is now a step of its own that runs only when nothing fits after the old mending. Still on paper: not compiled, not tested. Conditions in full: [`../repair/README.md`](../repair/README.md).
- **Condition 3 grew:** besides the 1,000 recorded turns, every turn marked "mended" but not "odd" that can be found; their number is to be reported.
- **One more line with the result,** only described: the score without the pairs that had a fault on either side. Reader written before the look, not yet run: [`../repair/without.py`](../repair/without.py). It counts as faults what the test's rule does; a choice refused for something hidden isn't one.

### 21:07 UTC: strength test, first try, the one look: 50.78 ± 0.68 [50.09, 51.46] against Salamence v1.6; not called passed or failed until the manager has recomputed it

- **Expected** (before the test): 65% that the lower end is above 50, most likely 50.5 to 51.5.
- **What happened:** 16,000 games on real Showdown, 2 s a move, 75 teams nothing was tuned on, build of `0afe0c6af`. All games together, by pairs: **50.78 ± 0.68 [50.09, 51.46]**. The reader says SHOWN: the lower end is above 50, by nine hundredths of a point.
- **By memories** (160 of 50 pairs each): 50.77 ± 0.66 [50.11, 51.44], also above 50.
- **Described only:** closed sheets 50.46 ± 0.99 [49.47, 51.45], not shown by themselves; open sheets 51.09 ± 0.95 [50.14, 52.04]. By program files: 49.44 ± 1.95 (machine 0, 1,800 games), 50.63 ± 0.85 (helpers 1, 2, 4, 5, 7, 8), 51.86 ± 1.46 (helpers 3 and 6).
- **Clean:** 325,023 moves, two faults, one on each side (units 46 and 74, both known), four choices refused for something hidden, slowest move 2,747 ms, slowest preview 7,073 ms, no pair begun again. Without the two pairs with a fault the score is the same: 50.78 ± 0.68 [50.09, 51.46] over 15,996.
- **What it does not say:** nothing about the final test's bars (60% as the goal, eight matches), about people, or about the ladder machine. An edge of this size is about one game in 130.
- Raw files were committed before the look (`fa960006b`); outputs: [`verdict.txt`](../results/phase1/strength1/verdict.txt), [`without.txt`](../results/phase1/strength1/without.txt).

### 21:11 UTC: strength test PASSED (manager's recount), and the check at the ladder machine's steps starts

- **Recount** by the manager with a script of its own on all 80 raw files: 50.775 ± 0.685 [50.09, 51.46], the same figures as mine. By matchups of teams [50.07, 51.48]; without any one of the 75 teams between 50.67 and 50.93.
- **The wording that may be used:** "The build of `0afe0c6af` beats Salamence v1.6 on fresh teams at 2 s on machines with AMX, by 0.8 ± 0.7 points, both sheet kinds together. Closed sheets alone: not shown." It is not the final test and not a version yet. Best estimate of our edge from now on: 0.8 (before: 1.1).
- **The count of levers stays:** 13 failed, 1 kept. This was a test of the whole build, not of one piece.
- **Repair of the two faults:** compiles; six tests pass; without `starve` only its test fails, without `unbar` only its test fails. The comparison on recorded turns comes next.
- **Now:** the check at the ladder machine's steps, by [`LADDER_MACHINE.md`](LADDER_MACHINE.md): 16,200 simulator games on nine machines, seeds 49000 + 100 N + lot, one look. `lab/rounds/slow.sh` tried here on 16 games with seeds 54001 and 54002 (deleted, not part of anything): it works. With the smaller edge I lower my odds that it is shown from 75% to 60%.

### 22:55 UTC, Dec 29: the repair of the two faults changes nothing outside the turns it is for; it is now in the build (`g3`)

- **Expected:** old and repaired program answer the same in every turn the old one doesn't call "odd".
- **What happened,** same seed, 200 steps, eight recordings of 50 pairs of our own games ([`same.txt`](../results/phase1/repair/same.txt), tool [`same.py`](../repair/same.py)):
  - as recorded: 8,618 turns and 808 previews, **none differs**. None of these turns was mended or odd by itself;
  - bent on purpose (a lock that is wrong): 6,571 mended turns, 513 others, 2 odd. Both odd turns differ, as they should. **In one of the eight files 680 mended turns, 11 plain ones and 85 previews differ as well, all after that file's odd turn.**
- **Why, checked:** both programs draw from one random stream through all games. In the odd turn (119) the repaired one had one choice and didn't search, so every later draw shifted. With turn 119 left out for both, nothing in the file differs. In the other file with an odd turn both searched, and nothing after it differs.
- **By the letter** of condition 3 one file has mended turns that differ; by its sense (the repair touches only odd turns) it holds. That judgement is the manager's.
- **Corrected:** I had seen previews that don't repeat with the same seed, old against old, and suspected the clock or hash maps. Here all 1,616 previews repeat except the 85 after the shift. That was with one preview search and our small network at preview; for the wide one and 30 searches the question is open.
- **Limits:** one machine's program file, `r8` at preview instead of `c128`, 200 steps.
- `garchomp.patch` now holds the repair; built from the repo here: six tests pass, program `a5beeec7`. Every job of `pairs.sh` builds `g3` from now on; the strength test's build stays that of `0afe0c6af`.
- **Next:** 4,000 clean games (job `cleanf`) once the check at the ladder machine's steps is over (about 00:20) and the manager agrees.

### 23:01 UTC, Dec 29: the manager carries the strength result over to `g3`; the wide rounds are ready, not started

- **Ruling** (22:57): yes, the strength result counts for `g3`. The manager rebuilt it from v1.6 (exactly `g2` and `open_moves.patch`), ran the tests with and without each repair, and added up `same.txt` itself. **The wording wherever the result is quoted for `g3`:** "won by `0afe0c6af`; carried over to `g3`, whose second repair condition was met except for shifted random draws after one odd turn, judged after the score". (The condition is number 3 in [`../repair/README.md`](../repair/README.md).)
- **One limit of the counts:** an odd turn with at most one legal choice returns before the word "odd" is written, so it stands under "alone". "2 odd" is not an exact count of odd turns. None of those under "alone" differed.
- **For the clean games:** report how many turns were mended and odd by themselves. The engine writes that line to its error channel exactly when a turn is mended, odd or an error, and job `cleanf` keeps it. An odd turn left in `g3` is a case neither repair covers and is listed even if its answer was legal.
- Previews of `c128` that don't repeat: left at "reason not shown".
- **Wide rounds:** script, seeds and shards are fixed in [`WIDE_ROUNDS.md`](WIDE_ROUNDS.md); both rounds ran through in miniature here (`wideround.sh`, 160 games and 4 steps each). They start after the clean games. Odds unchanged: a third that they reach the match at one second, 1 in 7 that they pass it.

### 23:02 UTC, Dec 29: 4,100 clean games of `g3`: split and rule, before the first one

- **What:** job `cleanf` of `match/pairs.sh`: `g3` with `r8` (8 bits) and `c128` at preview against itself, real Showdown, 2 s, development teams, 41 units of 50 pairs, odd units closed sheets, even ones open. No score: both sides are the same.
- **Split:** helper 1 units 1 to 5, 2: 6 to 10, 3: 11 to 15, 4: 16 to 20, 5: 21 to 25, 6: 26 to 29, 7: 30 to 33, 8: 34 to 37, machine 0: 38 to 41. Each machine starts when its own part of the ladder-steps check is done, so nothing ever runs beside a timed game; games of the check stay unread until all 81 lots are there.
- **Clean means:** no illegal answer, no stand-in choice, no crash, no answer over 3 s, no preview over 8 s. A choice refused because of something hidden is no fault and is counted. Any fault is explained before the build is called clean. Turns mended and odd by themselves are counted from the kept error channel; every odd one is listed, legal or not.
- **Expected:** no fault (85%); some mended turns, 0 to 2 odd ones. Read with `python3 candidate/match/clean.py DIR cleanf 41`.

### 00:24 UTC, Dec 30: the check at the ladder machine's steps: 50.66 ± 0.69 [49.98, 51.35], NOT SHOWN

- **Expected:** lower end above 50, odds 60%.
- **What happened:** our build with 1,822 steps and 30 preview searches against Salamence v1.6 as on the ladder (1,623 steps, `pvgrid=1`, 45 searches), 16,200 simulator games, 81 lots, one look at 00:22: **50.66 ± 0.69 [49.98, 51.35]. Missed by two hundredths of a point. By the rule: "not shown there".** No games are added and nothing is played again.
- **By machine** (0 to 8): 50.2, 53.3, 48.6, 50.6, 49.9, 50.7, 50.3, 50.1, 52.2, each ± 2.0 to 2.1. Differences between machines mean nothing here: everything is counted in steps.
- **What it says:** the middle is about where the strength test's was (0.78 ± 0.68), so there is no sign that the edge goes away with fewer steps, and no proof that it stays. The program played was that of the strength test's kind without the repair (simulator, no Showdown).
- **By the rule** nothing in the build changes. It is no lever, so the count stays 13 failed, 1 kept.
- My watcher counted machine 0 as done at 00:15 because of an old line of the trial; I noticed it by the number of files (80), before any score was read. All 81 raw files were committed before the look (`bfd7dd707`, `e5007d7f4`).
- Raw files, sums and output: `results/phase1/slow/`. Command: `python3 candidate/lab/rounds/final.py all candidate/results/phase1/slow 0,1,2,3,4,5,6,7,8 9 100`.
- **Running:** clean games of `g3` on all nine machines, the last ones (here) since 00:23.

### 00:26 UTC, Dec 30: the odds of bar 1 can be recomputed (`match/odds.py`); the engines are the same as yesterday

- The manager recounted the ladder-steps check: the same numbers, not shown, no games added. It wants to be able to recompute the odds on the final test's page. The first calculation's script wasn't kept (my omission); `match/odds.py` is written anew with every assumption in one table: 0.8 in 100 as written, 16 with 20,000 games a sheet kind against Salamence, 34 with 20,000 against Dragonite open as well (the draft said 1, 16 and 33).
- Two of its inputs are guesses, not measurements: Salamence v1.6 is as good as v1.5 against Tyranitar, give or take 1; Metagross v0.3 against v0.2 and Salamence v1.4 to v1.5 together +2, give or take 3. Neither decides anything: those four cells pass in 95 worlds of 100 or more.
- Newest engines on main at 00:30: unchanged (Dragonite v1.14.1 and v1.15, Tyranitar v1.12, Salamence v1.6; Metagross's branch has no commit since Dec 26).

### 01:39 UTC, Dec 30: final test's page after the manager's review: a range instead of one number, one recommendation, details up to date

- The manager's own program gives the same odds (0.8 / 16.0 / 34.1). It named the two kind assumptions: the edge counts in full against the other engines (never measured), and it comes from one narrow pass. The page now shows a range: as written 1 in 100 or less, A 16 to 6, B 34 to 14, and 0.1 / 3 / 8 if both are wrong at once (mine; `match/odds.py` prints all of it).
- **Recommendation on the page: B** (20,000 games in each of the two Salamence matches and in Dragonite's with open sheets), with its price and what may be said after a pass or a miss.
- **Two things the test needs don't exist yet and the page says so:** strong players with a habit (bar 3; I build them by Jan 5) and the student exploiter (bar 2; by Jan 6). Both are tried on older engines only, never with the candidate.
- [`FINAL_TEST_DETAILS.md`](FINAL_TEST_DETAILS.md) is rewritten to today (sixth version): opponents, candidate, teams already drawn, nine machines, hours. New there: the strength test already met Salamence v1.6, the one exception to "met only in the final test".

### 02:10 UTC, Dec 30: 4,100 clean games of `g3`: no fault, no turn mended or odd; wide round 1 starts

- **Expected:** no fault (85%), some mended turns, 0 to 2 odd ones. **What happened:** 41 units, 2,100 games closed and 2,000 open, 88,123 moves: **no illegal answer, no stand-in, no crash, no timeout, no refused choice; slowest move 2,448 ms, slowest preview 6,966 ms; no pair begun again.** By the rule the build is clean.
- **Turns mended by themselves: 0. Odd: 0.** I had expected some mended ones. To be sure the zero is real I sent ten turns with a lock that is wrong on purpose through the same start script and harness: all ten lines came out on the error channel, which the runner writes to the logs kept with every unit. So the old mending and the new repair are both needed very rarely; these games say nothing about how the repair does in a real game, only the tests and the bent turns do.
- Three program files, each with both sheet kinds: `f1a46446` (helpers 1, 2, 4, 5, 7, 8), `27b2fca6` (3, 6), `a5beeec7` (here). Raw and output: `results/phase1/clean3/`; `python3 candidate/match/clean.py candidate/results/phase1/clean3 cleanf 41`.
- **What it can't rule out:** a fault as rare as the two of the strength test (one in 16,000 games a side) would have been missed three times in four.
- **Fresh teams** for a possible second strength test, not drawn: 116 new sixes since Dec 24 that are neither known nor in Dec 29's draw (69 of them from Dec 29's events). Showdown rejects about a ninth, and the 21 it rejected yesterday are among them, so about 90 usable today.
- **Wide round 1** was ordered at 02:10 on helpers 1 to 8, commit `22b98eaa6`, rule and seeds as written on Dec 29. One look when all eight matches are there.

### 02:16 UTC, Dec 30: strong habit players: rule before anything is built

- The manager accepted the clean games (its own recount) and puts the final test's page to the owner itself; nothing of the final test is played before the owner's own words, and the 100 teams stay locked. Asked of me meanwhile: the strong habit players, then the student exploiter, on older engines only, with the measure of "strong" written down first.
- Rule: [`../habit/README.md`](../habit/README.md). Strong = 40% or more against the engine it is built from (Salamence v1.3); a real difference = that engine keeps the habit by itself at most 80 times in 100. New question the page didn't ask: whether knowing the habit is worth at least the 2.5 points the final test needs to see.


### Strong habit players: built, 48,000 games start, 02:26 UTC

Patch, scripts and checks: `candidate/habit/`. In a trial of 200 games of plain v1.3 on other seeds, habits 10, 11 and 14 were ones it keeps by itself 82 to 85 times in 100, so they will probably not count; the first eight all looked different enough, so it hangs on their strength. A trial of 50 to 100 games says nothing about that. The rule stays as written. Helper 1 couldn't free disk space (its session's safety check refused the deletion; Hank has been asked there). If there is no answer when its shards are sent, a helper with more room does the learning step instead; nothing gets deleted.


### Student exploiter built; another helper can do the learning step, 02:35 UTC

- **Student** (`candidate/student/`, rule at `117dfae31`): its model refits after every game in well under a second. First trial against an older Salamence, 4 runs of 60 games at 100 steps against 40, seed 62001, for faults only: none seen; the guess at the reply got better in all four runs. Tuning goes on, never against Metagross v0.2.
- **`LEARNER=8`** in `wideround.sh`: tried in miniature (2 makers, 4 shards of 40 games, 4 steps), runs through. Used only if helper 1's disk isn't cleared by its owner's yes.
- My message to the manager about the habit players carried the wrong time (02:40); it was 02:27.


### The manager's answer, 02:35 UTC

No objection to the numbers of the habit players or the student. The student's extra condition (learning must be what helps) is now on the final test's page, marked as added after the page went to the owner; if it reaches 55 without that, it is reported as a deeper player that beats Metagross v0.2. **Helper 8 does the learning step of wide round 1** in any case; helper 1 deletes nothing. Orders sent to both; same shards, steps, seed and start (`w4`, checked by its checksum).


### Student exploiter, first tuning run: a lead at most, 03:18 UTC

Against an older Salamence (the bench's, 50 steps; the student 250), 8 runs of 200 games and its twin on the same teams, seed 62010. Tuning, decides nothing. Raw: `results/phase1/student/`.

- Games 101 to 200: student 59.8 ± 12.5, twin 55.1 ± 11.2, **learning +4.6 ± 13.9: not shown.** Open +1.3 ± 14.6, closed +8.0 ± 20.1.
- Its guess at the reply did get better: log chance -2.43 to -2.05 a turn, first guess right 29% to 36%.
- **The runs differ by far more than their games' luck:** learning ran from -14 to +27 points, spread 17, where luck alone gives 7. Most of it is which four are brought, so a student that settles early on a bad plan stays there.
- **So changed:** in the first hundred games, which don't count, plans not tried yet get their turn; results of old games no longer fade (the opponent doesn't change); it trusts what the opponent brought before up to 95% instead of 75%.
- **Power:** at this spread 30 runs show learning only to within ± 6. I look at it again after the second tuning run (16 runs, seed 62020) and, if needed, raise the number of runs before the test, never after.


### Student exploiter: the second tuning run is a clear lead; its test is frozen, 04:45 UTC

16 runs of 200 games against an older Salamence (150 steps against 50), new teams, seed 62020. Tuning, not the test. Raw: `results/phase1/student/t2*.xz`.

- Games 101 to 200: **student 66.7 ± 8.1, twin 53.8 ± 13.3, learning +12.9 ± 8.9** (open +17.3 ± 17.5, closed +8.6 ± 9.1). In the first hundred games +7.5 ± 9.0.
- It guesses better in all 16 runs (0.17 to 0.41 of log chance a turn) and plays another move than its own search on 36% of its turns.
- **Bad news for us:** an opponent that studies us without any copy may take a lot, because an engine that always plays the same way against the same six can be learned. Against this weak opponent; the test says whether it holds against Metagross v0.2.
- The test (`candidate/student/test.sh`, 12,000 games) starts when the habit players' games are over on this machine; about three hours. Size and rule unchanged.


### Wide round 1: 51.19 ± 0.64, goes on, 05:14 UTC

16,000 quick games (48 steps a move) of the new wide network `cb68851a` against its parent `w4`, read once; needed 50.5 or more. Raw: `results/phase1/wide1/`, details in [`WIDE_ROUNDS.md`](WIDE_ROUNDS.md). Expected was +0.5, it came out at +1.2. A true gain of nothing would have gone on 7 times in 100. Round 2 is ordered on all eight helpers. **Odds now:** round 2 passes 60%, the match at one second against `r8` 30% (before: a third and 1 in 7).


### Strong habit players: only four of twelve count, fewer than six: STOPPED by the rule, 06:16 UTC

48,000 simulator games, read once. Raw: `results/phase1/habit/` (committed first, `9423579ca`); `python3 candidate/habit/read.py candidate/results/phase1/habit`.

| Habit | Score v v1.3 without a habit (needed 40) | v1.3 keeps it by itself (at most 80 in 100) | Counts | Gain of the told one |
|---|---|---|---|---|
| 1 opens with Protect | 45.75 ± 1.88 | 23.2 | yes | +2.95 ± 2.30 |
| 2 never protects | 44.00 ± 1.86 | 74.6 | yes | +7.35 ± 2.28 |
| 3 attacks the left one | 35.30 ± 1.83 | 54.0 | no, too weak | +15.75 ± 2.29 |
| 4 never switches | 44.50 ± 1.87 | 72.2 | yes | +6.55 ± 2.41 |
| 5 switches out the hurt | 38.30 ± 1.81 | 20.1 | no, too weak | +7.80 ± 1.81 |
| 6 repeats the move | 19.00 ± 1.56 | 25.0 | no, too weak | +8.30 ± 1.64 |
| 7 left one protects on odd turns | 37.10 ± 1.84 | 17.4 | no, too weak | +12.45 ± 2.11 |
| 8 attacks the weaker one | 40.70 ± 1.86 | 54.4 | yes | +12.55 ± 2.12 |
| 10 both on the same one | 49.20 ± 1.82 | 82.9 | no, no real difference | +3.15 ± 2.40 |
| 11 never the same one | 47.70 ± 1.81 | 83.2 | no, no real difference | +1.05 ± 2.28 |
| 12 moves that hit both | 37.65 ± 1.89 | 27.4 | no, too weak | +8.35 ± 1.98 |
| 14 protects beside a switch | 47.60 ± 1.74 | 83.8 | no, no real difference | +0.95 ± 2.24 |

- **Expected** seven to nine that count; it was four (1, 2, 4, 8). The small trial had already hinted that 10, 11 and 14 would fall. Habit 8 passes by 0.7 points, well inside its interval.
- **There is something to read:** the told one gains +7.35 ± 1.14 over the four, all four together; needed was a lower end above 2.5. That is about the most a reader could know, from the first turn on; one that has to learn the habit gets less.
- **What follows:** the rule says report and stop, and no habit is changed, softened or replaced after its games. So bar 3's habit half has no eight strong players, and the 100 Showdown games a player are not played. Using the four instead of eight would be a change of the final test made after seeing these numbers; only the owner can say yes to it. The candidate and its twin have met none of them.


### Wide round 2: 50.52 ± 0.64, CLOSED, 08:20 UTC

16,000 quick games (48 steps a move) of round 2's network `0edf09ba` against `w4` (`6d5bda3a`), read once: **50.52 ± 0.64 [49.89, 51.16]**. The rule needed a lower end above 50.5. **Closed: the match at one second against `r8` is not played, and `g3` stays the build.** Raw: `results/phase1/wide2/` (committed first, `730afe4b7`); `python3 candidate/lab/rounds/wideround.py 2 candidate/results/phase1/wide2`. Machines 49.4 to 51.6.

- **Expected:** passes 60%. It isn't even shown better than the start. Round 1's network had 51.19 ± 0.64 against the same `w4`; whether round 2 made it worse or round 1 was lucky can't be told apart (the difference, 0.67, has an interval of about ± 0.9).
- **Not done:** sending round 1's network to the match instead. The rule asks for both rounds, and choosing the better of two after the look would be picking.
- **What it says:** 2.4 million practice games by a better judge bring at most about a point at quick speed. More self-play has now stopped helping the wide network too, as it had the small one after eight rounds.
- **Count: 14 levers failed, 1 kept** (the manager counts one more).


### 16,000 more clean games of `g3`: split and rule, before the first one, 08:21 UTC

- **What:** the same job `cleanf` as on Dec 29, same commit `27b96dbdd`, so the same program, runner, networks and settings: `g3` against itself in real Showdown, 2 s, development teams, 160 new units of 50 pairs, numbers 42 to 201, seeds `cleanf42` to `cleanf201`; odd units closed sheets, even ones open. No score is read; both sides are the same.
- **Split:** helper N plays units 42 + 20 (N - 1) to 61 + 20 (N - 1). Helpers 1 to 8, nothing else beside it, about seven to eight hours.
- **Clean means** what it meant: no illegal answer, no stand-in choice, no crash, no answer over 3 s, no preview over 8 s. Refusals because of something hidden are counted, no fault. Every mended turn is counted, every odd one listed, legal or not.
- **Rule:** every fault is reported with its cause. A fault in our or the shared code is repaired only under the three conditions of [`../repair/README.md`](../repair/README.md), which count word for word; in short: (1) the repair acts only where the old program had a fault, (2) a test fails without it and passes with it, (3) on recorded turns the old and the repaired program answer alike, now with a random stream of its own for every turn or the odd turn left out. Then 4,000 clean games again. All units are played whatever the first ones show.
- **What it can say:** no fault in all 20,100 games means fewer than about one in 6,700 games (95%).
- **Expected:** no fault 70%. One look when all 160 are there: `python3 candidate/match/clean.py DIR cleanf 201`, with the 41 old units in the same folder.
- **Why:** the manager's order (08:21). The wide rounds are closed, so `g3` is what will be frozen.

### 09:19 UTC, Dec 30: "mega swarm development": independent proposals ordered; what else changed this morning
- **The owner's words** (09:05, in the manager's session, read there by the builder): "mega swarm development". The manager reads it as more hands on development, extra helper sessions included, and set the number at up to eight more. Money, ladder, pull requests and the test's rules aren't covered.
- **Order:** independent proposals first ([`PROPOSALS_BRIEF.md`](PROPOSALS_BRIEF.md)): the eight present helpers, one area each, reading only, due 10:20. Then one page `MEGA_SWARM.md` with 6 to 10 ranked tracks. No new session before the manager has it.
- **Against luck** (manager, 09:05): a screening look only chooses what goes on. Kept is only what wins a second match on new seeds: 16,000 games at one second against `g3`, one look, lower end of the 99% interval above 50. A ceiling of at least one point comes before any building. Winners are tested together, not added up. Last start of a deciding match Jan 4; Showdown check, clean games and strength test read by Jan 7, else `g3` plays the final test.
- **Tyranitar v1.13** came out at 01:42, after the engines were last looked at (00:30) and before the owner was asked. Builder's omission. The owner is asked which version counts; until then the rules aren't frozen.
- **Strangers and habits of bar 3 are played on Showdown** (manager, 09:10): strangers with 12,000 games a side and margin -2, not the easier 3,000 and -4 the details allowed.
- **Runners and reader for bars 1, 3 and 4 are written** ([`../final/`](../final/)), not run yet.

### 09:28 UTC, Dec 30: the student exploiter COUNTS: 64.6 ± 8.1, learning +6.1 ± 3.9 (its one look)
Rule and frozen build: [`../student/README.md`](../student/README.md). 30 runs of 200 games each for the student and its twin against Metagross v0.2, 12,000 games, none missing. Raw committed before the look (`878a6c634`): `results/phase1/student/{student,twin}.txt.xz`. Command: `python3 candidate/student/read.py student.txt twin.txt`; counted again from the raw games by a second script, same numbers.

| Games 101 to 200 | Score |
|---|---|
| student | **64.6 ± 8.1** (needed 55) |
| its twin, which never learns | 58.5 ± 8.6 |
| **learning** | **+6.1 ± 3.9** (needed: lower end above 0) |
| learning, open / closed sheets | +5.8 ± 5.2 / +6.6 ± 6.3 |
| learning, games 1 to 100 | +5.4 ± 3.4 |

- **Expected:** student 60 (55 to 65), learning +7 (0 to 14), both conditions 55%. **Happened:** both met.
- **It counts as an exploiter,** so bar 2's second line will be played and can end in "fail", no longer only in "not shown". Before that it has to reach 55 again at 10 s against 2 s, as the page asks.
- **Bad news for bar 2:** an opponent without any copy of us can learn to beat an engine that always plays its likeliest move, and ours does that.
- **What it doesn't show:** nothing about the candidate, which it never met. 58.5 of the 64.6 it has without learning: another engine than its opponent's, and five times the steps. Teams were the same for 200 games, the opponent was one engine. What part is learned at preview, from sets, and from moves isn't separated.
- **Described only:** its guess at the reply is right in 37% of the turns after learning, 31% before. It plays another move than the safe one on 31% of its turns.
- **Use for us:** the first clear proof that learning an opponent pays in games. It becomes track 1 of [`MEGA_SWARM.md`](MEGA_SWARM.md).

### 09:44 UTC, Dec 30: six tracks started; two faults found in the final test's runners
- **Manager's go, 09:29,** with rulings: track 1 allowed, because trust earned game by game is new evidence; its twin is `g3` with its memory, its deciding match is the gain over `g3` against engines never met before; two exploiters must not gain more than 2 points on it. Six new sessions. If fewer than 30 new teams exist on Jan 3, the strength test takes the first try's 75 with new seeds and says so; nobody tunes on them until then. Repairs that change ordinary play go into one build: it takes `g3`'s place only with a 95% lower end above 49 over 16,000 games, 4,000 clean games and the strength test.
- **Started 09:43:** sessions "Garchomp track 1" to "6", branches `claude/garchomp-track-1` to `-6`, rules and briefs in [`../tracks/`](../tracks/README.md). Ceilings by Dec 31, 18:00 UTC.
- **Final test's runner for bar 1, tried in miniature** (four games a match, development teams, seeds "trial", no score read): all eight matches run to the end.
- **Two faults found by it, both mine, both of the kind that would have made an opponent weaker without a word:** (1) the file named as Salamence v1.6's battle network was v1.4's; `play.sh` refused it by its hash, `meet.sh` had no such check and has one now. (2) The word ENGINE in Dragonite's settings, which the versus program replaces by the path of its engine, stood there unreplaced: with closed sheets the warm-up failed, with open sheets nothing was noticed, because another program chooses there nearly everywhere. Now the runners refuse any setting that names a file that isn't there.
- **The lesson:** "no fault in the miniature" doesn't show that an opponent is whole. Before the freeze each opponent also has to give the same answers as the release's own match program on the same recorded positions.

### 10:04 UTC, Dec 30: six half pages in, ceilings running; which "r8" is which; six of eight opponents play their release's settings
- **All six tracks committed rule and expectation before their first counted game:** track 1 `35475d385` (steps raised to 1,800 in `e918b9143`, before the first counted game), 2 `b769f5bb5`, 3 `f365ce26e`, 4 `51e6af049`, 5 `021f5a05d`, 6 `2eab599ef`; each page is `candidate/tracks/N/PAGE.md` on branch `claude/garchomp-track-N`. Every drop line says whether the middle or an end counts.
- **Their own odds of a kept gain:** track 1 8%, 2 1 in 30, 3 1 in 15 (repairs) and 1 in 12 (told spreads), 4 1 in 40, 6 1 in 20; track 5 gives under 1 in 20 that bar 2's 55 is ever met by it. If independent, about one in four that any of them is kept.
- **Changes from the briefs:** track 2: "both seats" closed without a test, `r8` answers both seats alike by construction (largest difference 0.000003 on 80 boards). Track 4: the long search is about 27 times `g3`'s, not 100. Track 5: 2,000 pairs for each rule's exploiter if both rules are still in. Track 1: `g3`'s memory is filed by name and six together, so in bar 1 it is nearly always empty.
- **A name used twice (track 2's find):** "r8" in `results/phase1/truth/` is Salamence v1.4's network (`718ef566`), not our `r8` (`dcc70495`). So "14.8 points away from perfect knowledge" was never `g3`'s number. Track 2 makes the positions again and asks the right one.
- **Settings of the final test's opponents against their releases' own match program** (`candidate/final/same.py`): the same for Salamence v1.6, Tyranitar and Metagross, both sheet kinds. Both Dragonite ones still have to be tried again after the repair of the path.
- **Miniature of `meet.sh`** (bars 3 and 4), 13 units so far: no fault. Previews of 8.0 to 8.1 s in it are the opponent's, an older engine; ours stay at 6.9 s.

### 10:20 UTC, Dec 30: the final test's reader tried on made-up results; bar 2's program, rule and entry tests, before any counted game
- **Reader for bars 1, 3, 4** (`candidate/final/read.py`, tried by `madeup.py`): 30 made-up cases with a known answer, all as they must be. It refuses a missing or double game, a missing unit, one seed twice, another opponent, network, program, runner or team file; it counts our faults and not the opponent's. One mistake of mine found while writing it: a condition on the kind of sheets that didn't always bite; mended.
- **Miniature, bar 4:** the rule-based player answers at once and the clock wrapper couldn't take that; mended in `meet.js`, tried again. Both Dragonites now play with the right engine, no fault.
- **Bar 2** ([`../final/bar2/`](../final/bar2/README.md)): both exploiters in one program, with clocks, against `g3` with its own memory (track 1's port, copied) or Metagross v0.2. New for the copy: it no longer sees which two of ours wait in the back, asks its copy only in positions it can believe possible, and also uses it at preview.
- **Rule for the entry tests:** 55 or more, in the middle, against Metagross v0.2 at 10 s against 2 s. Student: 30 runs of 200, games 101 to 200, seed 97200. Copy: 1,000 games, seed 97100, with the best of six settings, chosen on machine 0 against `g3` with development teams at a fifth of the times (1,000 games each, seed 97001).
- **Expected:** student 62, 85% that it counts; copy 58, 80%.
- **Proposal to the manager:** the network trained against us (E1b) is made only if the copy's line doesn't already read "fail".
- Disk: 12 GB of training games of a lever closed on Dec 28 deleted on machine 0 (own self-play, can be made again; networks, losses and matches kept).

### 10:48 UTC, Dec 30: manager's answer to the six pages; opponents of our earlier Showdown decisions checked
- **Pages accepted** (10:05), the four changes too. One correction: track 1's two unmet engines can't be Dragonite v1.8 and Tyranitar v1.8, both are returning opponents of bar 3. Track 1 names two others (Dragonite v1.9 to v1.13, Tyranitar v1.9 to v1.11) before it reads its ceiling. No rule changes now, no games are added to a result near its line.
- **Was the wrong network file of the runner ever in a match that decided something? No.** All 40 units of `r8` against v1.6 (51.08) and all 80 of the strength test name `46a47ab6`, Salamence v1.6's battle network.
- **The number 14.8** is corrected where it stands (this log, `CEILING.md`, `STATE.md`).
- **Before the final test each opponent has to be shown whole** (manager). Way chosen: `candidate/final/whole.py` starts the release's own match program and ours and compares the opponents' live processes: program file, arguments, folder, environment. Same program, same input, same rules is stronger than 200 games, which would only show a loss of seven points or more.
- **Habit players on Showdown, 12 games each, read from the battle logs:** 1 opened with Protect in 11 of 12, 2 never protected, 4 never switched by itself (the player without a habit did 28 times).

## 10:52 UTC: the rules page written as accepted; track 3's repairs; track 1's deciding engines
- `FINAL_TEST.md` and `FINAL_TEST_DETAILS.md` rewritten as the owner accepted them, with the manager's rulings of 09:19. Not frozen: Tyranitar v1.13 with 8,000 games and bar 2 in the simulator wait for the owner. New in it: which machine plays which units.
- **Track 3, part A** (099affa8e on its branch): 500 games of g3, 0.78 side-turns in 100 off from causes that can be repaired [0.27, 1.28]; stop line 0.5, so it goes on, narrowly. A new fault: every forme taken in battle (Palafin-Hero, Mimikyu-Busted) is lost when the position is rebuilt. Its patch of repairs is being corrected (a pre-Mega ability was kept too, two rounding cases); no match before the corrected one, promised for about 12:30.
- **Track 1** keeps Dragonite v1.12 and Tyranitar v1.10 for its deciding match (29d7ce971), named before any score. Tyranitar v1.10 stood in Versus results quoted in this log and in a count of repeated first actions; no match of ours used it and nothing was fitted to it.

## 11:49 UTC: the final test's programs tried to the end; every opponent shown whole; the copy's settings match started
- **Miniature of bars 1, 3 and 4 finished:** all eight matches of bar 1, all six returning opponents, all five habit players, all five strangers, both simple players. After the two repairs of this morning (wrong network for Salamence v1.6, a missing path for Dragonite) and the one for the rule-based player: no fault on our side, slowest move 2.36 s, slowest preview 7.07 s. The readers read it all; no score was printed. About one answer in six comes in under a second, so word for word "1 to 3 seconds" fails for certain.
- **Every opponent of bar 1 is whole** ([`../final/whole.py`](../final/whole.py), output in `results/phase1/final_trial/whole.txt`). Each release's own match script and our runner were started, and the opponent's live programs have the same file, arguments, variables and network in all eight matches, checkouts unchanged. Two things it doesn't show: Dragonite v1.14.1's own program starts only when its preview book knows the opponent's six, which didn't happen in either; its path and settings are compared as text only (`same.py`). And the older engines of bar 3 aren't covered; both arms meet the same ones, so a weak one can't favour us.
- **First runs of the check said "different" five times,** all by the check's own fault: Salamence's network is built into the program when no variable names it, and the releases' scripts hand `SAL_SET` to programs that don't hold that name at all.
- **Bar 2's four jobs tried at a tenth of the times,** 16 games each: they run, the clocks hold, the reader reads them. The script waited half an hour after its end when read through a pipe; mended. In the copy's job g3's copy takes 0.35 s for a preview however little it is given; at full time it has 1 s.
- **Started now:** `tune.sh`, six settings of the copy against g3, 1,000 games each at a fifth of the times, read once with `read.py tune` (rule: highest middle, `../final/bar2/README.md`).

## 12:19 UTC: a check asked for by the manager finds two older engines below strength in bar 3's runner
- **Bad news, mine:** in `meet.sh`, Metagross v0.2 with closed sheets ran without its own `belief=1`, `blind=0.3` and its book of teams, and Salamence v1.3 with closed sheets (also the habit players built on it) without `bk`. Both arms would have met the same weakened players. Found by comparing with the releases' match scripts; mended, `same.py` now covers the older engines. No counted game was touched; the habit players were chosen in the simulator, which has no `bk` at all.
- **Bar 1's opponents against their releases' own record** ([`../final/loaded.py`](../final/loaded.py)): all seven programs, built again from freshly fetched commits with the commands of `versus/setup.sh`, are ours bit for bit. Every file they opened in whole games is byte for byte the commit's. First output: `results/phase1/final_trial/loaded.first.txt`; its "NOT SHOWN" is only git's pointer file `.git`, now left out; a clean run is under way.
- **Corrected:** Dragonite v1.14.1's own program doesn't start "when its book knows the six". It needs a setting `book=`, for the ladder's own teams, which none of its published matches has. It never runs in a match; its moves and previews come from its patched Salamence, which is checked.
- **The copy's settings match** was stopped after a minute, unread, and goes to six helpers, one setting each. **E1b:** trainer written (`bar2/learn.sh`), rule in `bar2/README.md`, not tried yet.
- **Track 3's** patch must first meet the manager's conditions (a failing test for each repair, a new audit on a new seed); expected about 13:15, then its 16,000 games go first.

## 12:52 UTC: the opponents' files and settings, clean rerun
- `loaded.py files`, run afresh for all eight matches of bar 1 and the older engines of bar 3: **every file opened is the release's** (14 of 14). Not from a commit are only the book (hash written down in `versus/setup.sh`) and the built programs (rebuilt this morning, bit for bit the same). Output: `results/phase1/final_trial/loaded.txt`.
- `same.py`, now with the older engines of bar 3: **all eight and all four older engines, open and closed, and the habit players carry the settings of their own published matches** (`same.txt`). Tried on made-up faults: without `bk`, without `MG_SET`, with another network it says DIFFERENT each time.
- Repaired cells tried again so far: strangers against all four older engines, open and closed, and habit players 1, 2 and 0, 44 games, no fault. Our slowest move 2.30 s, preview 6.92 s. (The status line prints the slower of both sides: 8.12 s is an older opponent, set to 8.0.)
- The four habit players were chosen (06:16) while they played closed sheets without `bk`; the manager let the choice stand. They are played again on closed sheets now, for faults and habit counts only.

## 13:11 UTC: bar 3's repaired players, second miniature: no fault, and all four habits show
- Asked by the manager after the repair. Everything repaired was played again with closed sheets: Metagross v0.2 and Salamence v1.3 as strangers, Metagross v0.2 as a returning opponent (16 games), and habit players 1, 2, 4, 8 and the one without a habit (12 games each, now with their book of sets, `bk`). With the open-sheet cells 120 games. **No fault; our slowest move 2.30 s, preview 6.93 s; 119 of 633 answers under 1 s.** No score was read.
- **Habits, 12 games each, against the same player without a habit:** 1 opened with Protect in 12 of 12 (3 of 12); 2 never used it (27 times); 4 chose no switch (52), its 96 all followed a move or a faint; 8 aimed 34 of 40 single attacks at the weaker opponent (42 of 76). Scripts: `habit/shows_*.py`.
- Written down as the manager asked: **the four were chosen on Dec 30, 06:16, from closed games played without `bk`** (and open ones, where it changes nothing). The choice stands.

## 13:29 UTC: g4, track 3's repairs: checked, and the rule of its match, before the first game
- **What it is.** `g3` with six commits of track 3 (cec37ffbb, `repairs.patch`, sha256 88b12f78; ours: `build/g4.patch`). The search now keeps Leech Seed, binding moves, Glaive Rush, Curse and Destiny Bond, formes taken in battle, a traced ability on a Mega, and rebuilds the opponent's health as the middle of what a shown percentage can mean.
- **The manager's conditions.** Each repair has a test that fails without it (track 3's word; that they pass I saw myself: 18 of 18 harness tests, 12 of 12 of the rebuild, 6 of 6 of the program). New audit, new seed 930300, 500 games, track 3's reading, raw committed: `g3` 0.78 side-turns in 100 off [0.26, 1.31], patched 0.07 [-0.03, 0.17]. Read by me: the whole patch, and in Showdown's source that Champions rounds the shown percentage down and marks an exact half or fifth. Still wrong, listed as open: a disguised Zoroark, the last chip of a binding move, Gastro Acid, Stockpile, No Retreat, both rooms, Wish, Future Sight.
- **The match, job `repair1`:** `g4` against `g3` in real Showdown, one second a move, everything else the same, each side through its own harness; development teams, 160 units of 50 pairs = 16,000 games, seeds `repair1U`, odd units closed sheets, even open. Track 5's machine units 1 to 24 now, helper K units 25 + 17(K - 1) to 41 + 17(K - 1) after its clean games. Tried: 8 games, no fault.
- **Rule:** one look, `python3 candidate/match/pairs.py DIR repair1 160`, when all 160 are there. **95% lower end above 49: g4 goes on** to 4,000 clean games (job `cleang`) and the strength test at 99% on new teams, and takes `g3`'s place only after both. Otherwise `g3` stays and its faults are listed. No second try, no added games. The share of teams with a forme taken in battle is about 4 in 100, so the match mostly shows "no harm"; a gain is not to be claimed from it unless the lower end is above 50, and then with these words: development teams, one second.
- **Expected:** 50.2; passes about 4 in 5 (an equal build passes 4 in 5). Reader tried on made-up results: passes at 50.2, not at 49.2, refuses a missing unit or two equal programs.
- **E1b's trainer runs:** two small rounds against an older network (`a64`), 1.5 to 1.8 games a second, so about 8 rounds of 16,000 games in 24 hours.
- **Track 5 closed** (manager, 13:10): rule 1 costs 1.82 ± 0.73 where 0.7 was allowed.

## 13:33 UTC: E1b's 24 hours run; who does what until tonight
- **E1b** (`final/bar2/learn.sh`, commit cbfe78218, machine 0, until Dec 31, 13:31): the exploiter's own network, by results against the candidate. `g3` and `g4` are the same bot in the simulator (the repairs concern Showdown's log only). Its scores in `W/e1b.txt` are read by the script alone; nobody looks before the final test.
- **Track 5's machine:** `repair1` units 1 to 24. **Helpers 1 to 8:** the clean games until about 15:50, then `repair1` units 25 to 160, over about 21:30. Then the student's entry test, the copy's six settings, the copy's entry test.
- Salamence's session has been told of the four faults its v1.6 shares; for the final test v1.6 stays as released.

## 13:34 UTC: repair1, the manager's go, and what the whole path is worth, written before any result
- **Go** (manager, 13:34) by the rule in cbfe78218. It rebuilt the patch and took out four repairs one at a time (forme line, percentage, Trace condition, `link_sources`): each time exactly its own test failed. The new audit recounted from raw: 68 against 6 of 8,694 side-turns.
- **g4 takes `g3`'s place in about 1 case of 3 even if it is harmless or a little better.** The match passes about 4 in 5, but the strength test at 99% passes only about 4 in 10 if the true edge over v1.6 is 0.78 (standard error about 0.35). The rule stays, because the owner's page has it. It isn't loosened after the match.
- **Correction to the rule's text above:** the formes are rare (4 in 100 teams), but the percentage repair touches about three quarters of all positions. So this is a real strength match, not a formality.
- **If it fails,** `g3` stays with its listed faults. No single repair is picked out of the patch afterwards without a new rule and a new match.
- **E1b against `g4`:** if `g4` is frozen, first show that `g3` and `g4` make the same moves on the same seeds in the simulator. Until that is shown, E1b's network counts for `g3` only.

## 13:38 UTC: repair1 on track 5's machine: a first start without a game
- `pairs.sh` doesn't make the folder `W/nets` on a fresh machine and stopped with "a network is missing"; no game played. The folder is made by hand, the runner stays as it is, since all units must carry the same one. **`candidate/match/*` isn't to be changed until repair1 is over.** Track 5's number beside its test stays unfinished and unread (1,309 of 4,000).

## 14:44 UTC: track 2 (tell the judge what a Mega will do): dropped at the ceiling
- Its two lines, read once (raw first: `97f58a08`; result: `104f05566` on claude/garchomp-track-2, `candidate/tracks/2/`): **(a) failed:** `r8`'s squared error where both sides can still evolve is -9.7% [-47.8, +44.8] against boards where none can; +5% was asked. A weak test, three times wider than promised: "not shown that it reads them worse". **(c) passed:** seven numbers take 4.4% [+1.5, +7.1] off the squared error on 5,936 boards with a Mega to come; 2% was asked. Both were needed, so it stops.
- **What it did find:** mixing in `r8`'s answer to the board as it will be after evolving takes off 5.0% [+2.3, +7.6] (a reported line, not a deciding one). **Not followed up, for a reason:** 5% of 156.6 on 5,936 of 13,000 positions is about 0.00036 of squared error over all, on the scale of our loss at most about 0.0007. Our yardstick is 0.0022 for a point, so about 0.3 points at equal steps; and it needs a second network call on those boards, where half the steps have cost about a point before. Teaching it instead would stay under the 0.0012 that a course had to bring. An estimate, not a measurement.
- **A number we lacked:** on these 13,000 positions `r8` (ours, `dcc70495`) is 12.6 points off the truth on average (root of the mean square), from self-play at 100 steps. Salamence v1.4's 14.8 came from other positions; the two aren't to be compared.
- Its machine has no AMX, so it can't join the timed matches. Tracks 2 and 5 are closed; 1, 3 (part B), 4 and 6 run.

## 15:56 UTC: 20,100 clean games of g3: no fault (the one look)
- 16,000 new games (units 42 to 201, helpers 1 to 8) with the 4,100 old ones, real Showdown, 2 s, `g3` on both sides, development teams, half closed sheets. **Of 429,135 moves none illegal, no fallback, crash or timeout, no turn mended or odd, no game begun again. Slowest move 2,448 ms, preview 7,007 ms.** One runner, one setting, three program files (one per kind of machine path).
- Raw first: f361c9a0d, `results/phase1/clean16/`; output `clean.txt` there. Command: `python3 candidate/match/clean.py DIR cleanf 201`, DIR with the files of `clean3/` and `clean16/`.
- **What it says:** a fault comes in fewer than 1 in 6,700 such games (95%), or 1 in 13,400 a side. **What it doesn't:** bar 6 needs none in the 100,000 games and more of bars 1, 3 and 4. With no more knowledge than this, that is about 1 in 4 to 1 in 2, and the locked teams and other opponents bring situations these games didn't have. The page's "about 25 in 100" stays.
- `g3`'s conditions before the final test are met as far as games go. `g4` would need its own 4,000.

## 16:07 UTC: bar 2's program after its rebuild, and tonight's queue
- `bar2` was split into `play.rs` and `main.rs` at 12:00 so that E1b's training can share it. Compared piece by piece with the program tried before (ddc9683e5): only additions, all off unless `learn.rs` gives a hint, or a setting has `steps=` or `net=`; the student's code is untouched. Tried again with TRY=1: 16 games each of the student and the copy, whole files, no fault (E1b's training ran beside it, so the times there say nothing).
- **Queue:** helpers after `repair1`: the student's entry test (runs 0-3, 4-7, 8-11, 12-15, 16-19, 20-23, 24-26, 27-29), about 5 to 6 hours. Track 5's machine after its 24 units: the copy's six settings one after the other (`tune.sh ... none 1 2 3 4 5 6`), about 12 hours, files to `candidate/tracks/5/raw/tune/` on its branch. Rules in `final/bar2/README.md`, unchanged. **`candidate/final/bar2/` isn't to be changed until these are over.**

## Dec 30, 19:52 UTC: Clean games accepted; the student's job stopped in setup, repaired

- The manager recounted g3's 20,100 clean games from the raw files and accepted them (16:00).
- repair1: track 5's machine 24 of 24 units; helpers 4, 5, 7 and 8 done, the others on their last unit. No score read.
- The student's entry test failed to compile on helpers 4, 5, 7 and 8, before any game. Cause: the helpers' measuring bench still had a metagross.patch older than Dec 30, 03:18, and bar2/setup.sh accepted any bench it found. My fault: tried only on machine 0, where the bench was current. No result is touched: the program doesn't compile with an older bench.
- Repair: setup.sh compares the contents of all 11 changed files with today's and makes the bench again if they differ, or stops. Tried on a bench with the old patch: made again, equal to machine 0's in every file; a second run skips; a made-up change is found and repaired. The program and the runs' settings are unchanged. This breaks my own "bar2 is not changed tonight"; only setup.sh changed.

## Dec 30, 19:58 UTC: repair1 read once: g4 passes "no harm"; no gain shown

- 16,000 Showdown games, development teams, one second: **g4 scores 50.29 ± 0.69 [49.60, 50.98] against g3.** Rule: 95% lower end above 49. Passed, so g4 goes on. A gain is not shown (it needed the lower end above 50). Expected 50.2.
- Described only: closed sheets 49.93 ± 1.00, open 50.66 ± 0.95. Faults: refusals for a hidden trap, 2 a side, nothing else; slowest move 1,588 ms, preview 7,013 ms; no pair begun again. Raw bf8909b4f, committed before reading; output `results/phase1/repair1.txt`.
- I had said "all 160 units are in" at 19:52 from a watcher that had only reached its time limit, with 131 of the helpers' 136. Nothing was read then; the look came after all 160 were there and matched their hashes.
- **Next for g4:** 4,000 clean games (job `cleang`, read once with `clean.py DIR cleang 40`): units 1 to 20 on track 4's machine now; helpers after the student's test, helper K = 1 to 4 units 21 + 3(K - 1) to 23 + 3(K - 1), K = 5 to 8 units 33 + 2(K - 5) to 34 + 2(K - 5). Condition as for g3: no illegal move, fallback, timeout or crash; refusals for something hidden are listed. Then the strength test against Salamence v1.6 at 99% on new teams, by the rule for new teams of Jan 3. Until both are passed, g3 is the candidate.
- `pairs.sh` now makes the folder `W/nets` itself (it was missing on fresh machines); nothing else in it changed.

## Dec 30, 19:58 UTC: track 4 (moves never considered, endgames, dice, inner lists): dropped at its ceiling

- 600 positions, points a game for one side: cut moves +0.24 ± 0.40, endgames -0.12 ± 0.29, dice and time +0.42 ± 0.46, inner lists +0.18 ± 0.24; all together +0.72 ± 0.46. Rule: a cause's middle at least 1.0 with the lower end above 0. None. Nothing was built. Whole lists at 2 s come out worse than ours (-0.99 ± 0.82): the cut stays.
- Its own fault, told by itself: a 60 s limit made the widest searches about half as long as planned, so "all together" and the inner lists may be understated. Not run again; the rule was set beforehand. (track branch 7f5d0dc91)
- Closed so far: 14 levers, and tracks 2, 4 and 5. Kept: 1 lever. Still open: tracks 1, 3 (part B) and 6.

## Dec 30, 20:09 UTC: a check that the student's two program files play alike

- The manager recounted repair1 (same numbers; "no gain shown" is always said with it), accepted track 4's end, and asks for proof before the student's look that `aad78ad6` and `fc15473b` are the same source and play the same fixed-step game.
- `final/bar2/src/bin/samegame.rs`: the student against Metagross v0.2 and against g3, 60 games, 662 turns, fixed steps, learning on; checksum of every move. Machine 0 twice: the same, `e8af004493aa4d5b`. `bar2` built beside it is still `aad78ad6`. Helper 3 and helper 1 run it after their runs, because the test has a clock. If they differ, the test isn't read before the manager has decided.

## Dec 30, 20:49 UTC: track 3, part B: knowing the opponent's stat points is worth +1.52 [+0.03, +3.02] at most; a count comes before the games

- `g3` told the true stat points against `g3`, open sheets, 1 s, 4,000 games (seed 930100, track commit 3c25d347f), no fault. Its rule: stop if the upper end is under +2. Passed, narrowly. Expected 0 to +1.5.
- A real inference gets part of it (the track's guess: +0.5). To be kept in 16,000 games at 99% it needs a true gain of about 0.9 for an even chance.
- **Added before anything is built, stricter only:** count on the recorded open-sheet turns how much of the wrong "who moves first / is it a knockout" the inference recovers. Middle under one half: stopped without games. Otherwise the 4,000 games of its page.

- **The manager's rule replaces mine for that count** (20:49, messages crossed, nothing built yet): under one third recovered: stop; one third or more: the 4,000 games (seed 930200), then 16,000 at 99%. The script is committed before the count, and it must be shown that `infer.js` never sees the true sets. The ceiling was recounted: +1.52 ± 1.49; not above 0 at 99%.
- The student's test is read only after helpers 1 and 3 both show `e8af004493aa4d5b`; if they differ, the manager is told before any look.

- **Final word on the bar** (manager, 20:50, after both messages had crossed; nothing built or counted yet): **one half**, not one third. The other conditions stay.

## Dec 30, 20:59 UTC: track 3, part B (working out stat points): dropped at the count

- Recovered -0.13 [-0.24, -0.02], needed 0.5 (track commit e5850adef; script and rule committed before, a7ccee42d). Turns where the guess gets "who moves first" or "is it a knockout" wrong: g3's draws 15.9 in 100 [14.3, 17.6], with `infer.js` 18.0 [16.2, 19.8]; 1,318 turns, 139 games. No games are played. It saw no true spread (all changed in 5,348 records: the same output byte for byte).
- Seen afterwards, no rule on it: `infer.js` starts from a poorer guess (29.7) and learns down to 18.0, g3 starts from usage lists and learns nothing. Evidence applied to g3's own draws is an idea for after the final test, not a second try now.
- `cleang`: units 21 to 32 now on track 3's machine, 33 to 40 on the helpers after the student's test (replaces the division of 19:58).
- Closed: 14 levers, tracks 2, 3 (its repairs live on in g4), 4 and 5. Open: tracks 1 and 6.

- The source of `cleang` is that of repair1's g4: every machine builds from `build/g4.patch` (sha256 beab3bac969f2f82), the same file at cbfe78218 (repair1), 38bda78c2 (track 4's machine) and 618be99e9 (track 3's), and `build.sh` refuses a tree whose difference from v1.6 isn't that patch line for line. Program files so far: e86c0c89, 5b0040e4, a8a2a077; those of cleang stand in each unit's match.json and are listed at the reading. Track 3's `infer_open.patch` is committed on its branch.

## Dec 31, 03:33 UTC: an early ladder test of g3 is approved; its fault check, rule before the first game

**The owner's words** (typed in the manager's session, 03:28 UTC, read there by me): "yeah put it on stockvishy or stockvish bot, whichever isn't playing as ditto". The question was whether the current build may go on the public ladder as an early test, once a fault check without matrix tiles and a timing check on that machine pass. It covers `g3`, one account, the normal ladder. It doesn't cover `g4`, other accounts, tournaments or bar 5; the games don't count toward the final test. The integrator starts it, not I.

**Job `cleann`:** 600 games of `g3` against itself in real Showdown, six units, closed and open sheets in turn, development teams, 2 s a move, 6.8 s a preview, as the ladder will run it: the portable program (`PORTABLE=1`, x86-64-v3, called `g3p`), `SAL_NOTILES=1`, the ladder's own book of teams (`teams_md.json`).
- **Passes if** no illegal move, stand-in move, timeout or crash, no move over 3 s, no preview over 8 s. Refusals for something hidden are listed. Any one fault: no ladder until it is mended.
- No score is read (both sides are the same). The most memory one process took is written down.
- Expected: no fault (20,100 clean games of `g3` with tiles). The new risk is time: fewer steps, not longer answers.
- Units 1 to 3 on track 3's machine, 4 to 6 on track 4's. Both have tiles, turned off here; the ladder's machine has none and is slower, so its speed is a matter for the timing check there.

**Same games on both processor types** (bar 2's program): helpers 1 (`aad78ad6`) and 3 (`fc15473b`) both `e8af004493aa4d5b`, 60 games, 662 turns.

**From Salamence's session (03:31, their numbers, not checked):** our battle network `r8` beat v1.6's 51.5 ± 0.65 over 16,000 simulator games at the ladder machine's steps and is in v1.7's candidate. The final test keeps v1.6.

### 03:37 UTC, Dec 31: hand-over page for the ladder; the fault check had to be started twice

- **My mistake:** the first start of `cleann` stopped at once on both machines, before any game (a doubled path to the book of teams in `pairs.sh`). Repaired in `81cc5b2d5`, tried here with 8 tiny games, started again.
- **Page:** [`LADDER_HANDOVER.md`](LADDER_HANDOVER.md), with what the round answers, fixed before its first game. Still open there: the clean games, the memory each program takes, the integrator's timing check.
- **Its memory file is its own:** under `strace` the player opened no other memory. Team `d-00`: its six isn't among the 100 locked teams, nor is that of `team-00`.
- **To be written before the round is read:** the program that counts how often the first guess is right.

### 03:43 UTC, Dec 31: the portable program plays the same as the one built for this processor

2,050 recorded turns and 202 previews of our own games, same seed, 200 steps, both without tiles: **no answer differs**. Both programs had the one test line that fixes the steps. Output: `results/phase1/portable/same.txt`, tool `repair/same.py`. So what is known about `g3`'s play holds for `g3p`; only its speed may differ.

### 04:05 UTC, Dec 31: the student exploiter passes its entry test (one look)

- **Rule** (Dec 30, before the games): 30 runs of 200 games in a row against Metagross v0.2, development teams, simulator, its own 10 s a move against 2 s. Games 101 to 200 count; it counts as an exploiter with 55 or more in the middle.
- **Result: 69.57 ± 8.23** [61.33, 77.80] by runs. **It counts.** Open sheets 72.8 ± 10.1 (16 runs), closed 65.9 ± 14.5 (14 runs); games 1 to 100: 64.1 ± 8.2. I expected 62 (54 to 70).
- Times: 10.0 s a move, longest 10.2; Metagross 2.0 s, longest 2.1; previews up to 8.1 s. Runs 8 to 11 and 20 to 23 come from the other processor type; both types had played the same 60 games turn for turn before the look.
- **What it means:** bar 2 has an opponent that really exploits a strong engine. It says nothing yet about `g3`; the student meets it only in the final test.
- The interval is wide (30 runs). In the final test the same number of runs makes a clear pass (upper end at most 55) possible only if the student scores about 47 or less against us. That was known and is unchanged.
- Raw committed before the look (`9eaa11ea7`); output `results/phase1/student2/read.txt`. Still open for bar 2: the copy's six settings, then its entry test.

### 04:07 UTC, Dec 31: the student's 30 runs are really 15 pairs (found by the manager, confirmed)

- **What is written today:** `bar2/README.md`, `FINAL_TEST_DETAILS.md` and `read.py` all take the interval from the 30 runs. The code plays runs 2k and 2k+1 with the same two teams, sides swapped. My mistake: I wrote the rule without taking that into account.
- **Checked on the entry test:** correlation between the two runs of a pair -0.82. Over 30 runs 69.57 ± 8.23, over the 15 pairs 69.57 ± 3.77 (t, 14 degrees of freedom), as the manager has it. The verdict of the entry test doesn't depend on it (it goes by the middle).
- **What it would change in the final test** at this spread: a pass at about 51 or less instead of 47, a fail at about 59 or more instead of 63. So it makes both easier, not only the one we want.
- **Nothing is changed.** The verdict stays with the 30 runs until the owner decides, before any game of the final test. The reader now prints the other interval beside it, marked "NOT THE VERDICT".
- The copy's interval isn't touched: its unit is already the pair of games with the same teams swapped.

### The program that counts our first guesses on the ladder (04:31 UTC)

- `candidate/ladder/`: `engine.sh` starts the unchanged `g3` and keeps a copy of what it is told; `reads.sh` asks a second program, which only also prints its guesses, the same questions; `reads.py` counts, with intervals over opponents.
- **Tried** on 101 recorded games of our own (against our engine with Salamence's network: 36.3% [32.2, 40.3] of the shown moves, 28.7% of the leads, 17.0% of leads and back two) and on 4 games through `engine.sh` itself. Not on older ladder games, as I had promised: what the engine was told wasn't recorded in them.
- **The page was wrong on one point, mended before any ladder game:** the simulator's 12% and 34% count a guess as right only with its target and Mega Evolution. The harness reports neither, so the ladder's counts will look better than those for that reason alone. `compare.sh` gives the numbers to hold against: 200 games of the ladder's program against our human-like player, counted in the same way. No strength is read from them.
- A Pokémon we knock out before it moves shows nothing, so turns that went well for us are missing more often. The page says so.

### Clean games of `g4`: no fault (04:35 UTC)

- `python3 candidate/match/clean.py candidate/results/phase1/cleang cleang 40`, one look, raw files committed first (f965b42bc): **4,000 games, 85,455 moves, no trouble of any kind**, none mended or odd, slowest move 2,335 ms, slowest preview 6,959 ms, no pair begun again. Condition met.
- Program files: `a8a2a077` (units 1 to 20), `5b0040e4` (21 to 32, 35, 38), `e86c0c89` (33, 34, 36, 37, 39, 40). Runner: 38 units `cc39b80d`, 2 `64967ac9` (`pairs.sh` with the new job `cleann` or without).
- **Next for `g4`:** the strength test at 99% on new teams. Until it is passed, `g3` is the candidate. No gain of `g4` over `g3` is shown.

### Five changes to the final test accepted (04:35 UTC)

- The words and the five: [`DECISIONS.md`](DECISIONS.md), Dec 31, 04:20. In rules and readers since f02419b4f. Both readers tried on made-up results: pass, fail and "not shown" come out as they must, among them two sets of student runs in which one team swings each run by 14 points (49 is a pass, 61 a fail by pairs; by runs neither would be).
- **The entry test read again with the new reader:** 69.57 ± 3.77 by 15 pairs, ± 8.23 by 30 runs beside it, "COUNTS". Its verdict only asks for the middle.
- **Found while checking:** Tyranitar v1.14 (`fa6ba893b`) went out at 04:07 UTC, 13 minutes before the yes, which called v1.13 the newest; Metagross v0.4 (`ef59aac2`) on Dec 30 at 16:55. By the rule neither is an opponent. Neither was shown stronger: v1.14 against v1.13 48.9 ± 3.5 (its predictors of ladder players were fitted again), v0.4 against Salamence v1.3 +0.8 (-4.4 to +6.1) over v0.3. The page says so and no longer promises "the newest version of each".

### The ladder's start script records from the first game (04:37 UTC)

- Asked for by the manager. `engine.sh` now refuses to start without `REC` (empty means on purpose without a recording) and says so in its error output when the folder can't be written; the program itself plays on.
- **Proof:** four practice games through it with the ladder's lines (local Showdown, our human-like player): 26 choices of ours in the game files (7, 4, 7, 8), 26 recorded; 4 previews, 4 recorded; no trouble. The integrator repeats it with their own client on a local server before the first ladder game; that client I can't run here.
- The manager read the rules of f02419b4f and 28380a90b (accepted, not frozen) and recounted `g4`'s clean games: passed. Opponents stay; releases are looked at once more on Jan 7.

### The ladder build's fault check: passed (04:46 UTC)

- `python3 candidate/match/clean.py candidate/results/phase1/cleann cleann 6`, one look, raw files committed first (2a2907987): **600 games of `g3p` against itself without tiles (300 closed, 300 open), 12,950 moves, no trouble**; slowest move 2,234 ms, slowest preview 6,991 ms. One program file in all (`780c3ff3`). Two turns, both in unit 1, were mended (what we took to be open to us didn't fit Showdown's request, so the request decided; which belief was wrong isn't in the log), none odd. By the rule: passed.
- Most memory of one process: engine 220 MB, node 277 MB.
- Track 4's machine had begun with the earlier script and was stopped after about 10 games of unit 4, then started afresh, because every unit was to come from one commit (81cc5b2d5). Those 10 finished games had no fault either (longest move 1,997 ms, preview 6,793 ms, counted by that session with `hunt.py`, no winners read); games cut off by the stop aren't in that count.
- **What it doesn't show:** 600 games without a fault still allow about 1 in 200 (95%). The programs were warm, and nothing ran beside them.

### The ladder's yardstick: how often our first guess is right against the human-like player (05:31 UTC)

`compare.sh` on helper 5: 200 closed-sheet games of the ladder's build (`780c3ff3`) in real Showdown, development teams, a memory that starts empty for each pair of games. No fault, slowest move 2,180 ms, preview 6,928 ms. The score wasn't looked at. Raw and counts: `results/phase1/ladderref/`.

| First guess | Right | Counted |
|---|---|---|
| Move, both Pokémon, without target | 21.8% [18.8, 24.7] | 937 turns |
| Their two leads | 13.0% [8.3, 17.7] | 200 games |
| Leads and back two | 5.0% [2.0, 8.1] | 199 games |

- **We are too sure of ourselves against this player:** the first guess gets 33.7% in our forecast and is right 21.8% of the time. In 206 of 937 turns (22%) what they did wasn't among the moves we forecast at all; against our own engine that was 22 of 656 (3%).
- Left out: 334 turns where a choice stayed hidden, 23 without a choice. Counted again here from the same files: the same. With the two games of a pair as one unit the intervals are the same to within 0.1 point.
- Nothing is changed because of it: it is a yardstick for the ladder round, and no lever is opened from it.


## 06:33: search for rare faults on idle helpers (`cleanh`): the rule, before its first game

Ordered by the manager (Dec 31, 06:24). The eight helpers are idle until the copy's entry test and the strength test. Until then they look for the rare fault that 20,100 clean games of `g3` and 4,000 of `g4` did not show. The final test is 118,600 of our games, so a fault once in 30,000 games would still fail bar 6 more often than not.

- **What plays:** `g4` against itself, normal builds, the settings of the clean games (`cleang`), two seconds, two games at a time a machine, seeds nobody has used (`cleanh` + unit). Odd units closed sheets, even units open.
- **Teams:** of four units two with the 100 development teams, as ordered. The other two with a wide pool, my addition: 6,522 tournament teams (`match/widepool.js`, from the public team list that is in the repository). Reason: a rare fault sits in a rare Pokémon, item or move, and 100 teams hold few of those. None of the 100 locked teams and none of the first strength test's 75 has the same six as one of them.
- **Recording:** what the programs are told is copied to a file (`match/record.sh`; the programs are the unchanged ones). The copies of a unit are kept only if it has a fault, a mended turn, or an answer over the limits. So a fault can be played again. Tried first in small: 20 games here, no fault, stop and keeping both work (the first try of the keeping lost the recording; repaired before this rule).
- **Rule:** every illegal or stand-in move, timeout, crash, move over 3 s or preview over 8 s is read by hand and explained, and mended in both builds if possible. A mended build needs its own check that nothing else changed. What else follows is decided then, with the manager. Refusals nobody could foresee (hidden trapping, a hidden Imprison) are listed, not counted, as in the final test.
- **No score is read.** Looks after each 8,000 games (`match/clean.py DIR cleanh have`), and at once when a unit reports a fault.
- **End:** Jan 3, or earlier when something with a rule and a date needs the machine: `touch W/stop` ends it after the unit it is on. No number of games is promised, and "no fault in N games" will be said with N and the most it still allows (3 in N at 95%).
- **Units:** helper K has 1 + 200 (K − 1) to 200 K.


## 07:00: the copy's settings read once: 6 questions of 1 s, trust 0.75; its entry test starts

- Six settings against `g3`, development teams, a fifth of all times, 1,000 games each, seed 97001. Raw ae89433f8, committed before reading; output `results/phase1/copytune/read.txt`. Taken by the rule (highest middle): **6 questions of 1 s, trust 0.75.**
- **Bad news, no surprise:** all six settings score above 55 against `g3` with their whole intervals (lowest lower end 59.4). The best of six looks better than it is and the times were a fifth, so no score is quoted as the copy's strength; the final test gives that. But bar 2 staying "not met" is now as good as certain, if the copy passes its entry test. I had expected less than our earlier 65.9, because this copy doesn't see which two wait in the back; that wasn't borne out.
- After the look I also printed the open and closed halves of each setting. Nothing was chosen from them.
- **Entry test (rule unchanged, `final/bar2/README.md`):** against Metagross v0.2, development teams, full times, 1,000 games in 10 runs, seed 97100; counts at 55 or more in the middle. Expected 58 (54 to 62), 80% that it counts. One look, `read.py copy DIR`, when all ten runs are in.
- **Where:** the idle machines of track 5 (runs 0 to 3), track 4 (4 to 7) and track 3 (8 and 9), each run whole on one machine, at most four at once, nothing beside it. So the fault search on the helpers needn't stop. By the speed of the settings about 4 hours.


## 07:03: the copy's entry test: another program file on track 4's machine; the look waits for the same-game check

- Track 4 reports program `3cff2c0f`, neither of the two known files (`aad78ad6`, `fc15473b`). Likeliest cause, not shown: the program contains its own source folder, and that machine's is another. Its games go on.
- **Before the look:** all three machines run `samegame` after their games; every line must equal `final/bar2/samegame.txt`. If one differs, the manager is told before anything is read. What the check doesn't cover: it plays the student and both victims, not the copy's own few lines of asking and answering.


## 08:37: g4 and Salamence's v1.7 candidate are the same engine (page for the manager, no game)

- [`SALAMENCE_17.md`](SALAMENCE_17.md): v1.7's candidate (`a8775b4bb`) took over `r8`, 8 bits in battle and the same repairs. Both programs with `w8=1` answer 944 recorded choices at 300 steps identically, to every probability; with v1.7's own `w8=battle` 218 differ, less than another seed gives (366).
- **So if v1.7 passes, we have nothing stronger than the newest Salamence.** I advise against 16,000 games of g4 against it: expected 50.0, and a pass would mostly be luck. The manager decides.
- How the check was made: both sources with one line changed, so that `STEPS` fixes the number of steps (the shipped programs always play by the clock); `SAL_SEED=5`, previews left out; the game's lines are a recorded input of ours from Dec 29 (the first battle turn of each game is left out).
- **Track 4's third program file:** same commit, same compiler; here the same source gives another file in another folder on the same machine (`aad78ad6`, `86a65fd8`). `samegame` still comes before the look.


## 08:48: the match g4 v v1.7 is dropped (manager); the sameness check is in the repository

- `match/same17.sh`, input and outputs in `results/phase1/same17/`. Run again from scratch: the same numbers (0, 218 and 366 of 944).
- The manager puts the question "v1.6 or always the newest" to the owner. Until then nothing changes.
- **Next, paper only, by 18:00:** one page on what could be worth 1.5 points or more against strangers, at most three ideas, each with the cheapest check that could kill it in a day.


## Paper: what could be worth 1.5 points or more against strangers (08:53 UTC)

- **Asked by the manager (08:38 UTC), nothing played.** Page: `BIGGER_IDEAS.md`. Three larger ideas, each with the cheapest check that could kill it.
- **Answer:** nothing we know of is shown able to reach 1.5 against strangers with the same teams. A judge taught by 20 times more games is the one not ruled out, 1 in 10 by my reckoning; its check is one night on the eight helpers. A better team counts nothing in bars 1 to 4. Recognising the kind of player hangs on track 1's `told` arm, still unread.
- **Corrected before sending:** my draft said that telling engines from people after three games "had failed". It missed its bar narrowly (68% and 95% of the turns, 75% asked of both). What counts for strangers is the first game: 13 and 23%.


## Idea 1's check approved with three conditions; first its bar is measured (08:57 UTC)

- **The manager (08:54 UTC):** the check may run on idle track machines, not the 900 machine-hours. Before a game the rule must answer: (1) the bar of +3 doesn't fit "a network reaches half" and "half is left at one second", so +6, or show why not; (2) 100 of the disagreements again at one second, described only; (3) only the 240,000 new games count, one look, the interval by game. If the bar becomes 6 and I expect it to fail with near certainty: don't run it.
- **"A network reaches half" was a guess of mine.** It can be measured without a game: the 3,000 positions of seed 23, whose ends are known since Dec 27, judged by `c64` and by our `r8` (about five times the games), alone and in a search of 500 steps. `lab/share.py`: the share of the squared error that went, carried on to 20 times the games; the bar is 1.5 divided by that share.
- **Fixed before reading:** the search's row over all games counts, its middle sets the bar; the interval's upper end is said beside it. The five times is my rounding, kind to the idea: `c64` came from roughly a million games, `r8` from 4.8 million more. Assumed, not shown: that points lost go with the squared error.
- **Seen:** the first three lines of a one-minute trial, to see that the positions are the same (they are).
- **Expected:** a quarter, so a bar near +6.


## What more games do to the judge's error; idea 1's bar is 7.2; its check is ready (10:07 UTC)

- **3,000 positions of seed 23, one look:** inside a search of 500 steps `c64` is 8.8 points off, `r8` 8.2, the wide `w4` 7.9; standing still 13.6, 12.8, 11.8 (`share.out`). Five times the games took **12% [4, 19]** of the squared error. For 20 times that makes 21% (33% with the upper end), so the bar is **7.2** (4.6). I had expected a quarter and a bar near 6.
- **My page was wrong both ways.** The bar of +3 was far too low. But the reach was too low too: at the pace of `r8` (+1.54 in the simulator, +0.78 on Showdown) 20 times more would bring about +1.4 on Showdown, not +0.5 to +1. Odds of 1.5 or more: 1 in 6, not 1 in 10. All this is a line through two points.
- **The check's program is new:** `candidate/judge/` (rule, program, reader, runner). Tried on four games of another seed, played twice with 2 and 4 threads: the same lines. A first comparison looked different only because my time limit had cut the second run short.
- **Rule and expectation** in its README, before the first game that counts: middle at or above 7.2, one look, 2,000 games, seed 95100. I expect 4 (1 to 9), 1 in 5 that it passes: not near certain to fail, so it runs.


## Fault search, first look: 8,000 games of `g4`, no fault (10:17 UTC)

- 80 units (`cleanh`), real Showdown, 2 s, `g4` on both sides, half closed sheets; 48 units with the development teams, 32 with the wide pool of 6,522 tournament teams. Raw first (e20739b05f), then `clean.py DIR cleanh have`; output `results/phase1/cleanh/look1.txt`.
- **162,117 moves: none illegal, no stand-in, timeout or crash, no refusal for something hidden, no turn mended or odd, no pair begun again. Slowest move 2,370 ms, preview 7,031 ms.** Two program files, the known hashes. No score is printed.
- **What it says:** a fault comes in fewer than 1 in 2,670 such games (95%). With the 4,000 clean games before it, 1 in 4,000. **What it doesn't:** bar 6 needs none in about 100,000 games against other engines.
- The search goes on, next look at 160 units.
- **Perfect-judge check:** part 0 runs on track 2's machine since 10:14 (same program as here); parts 1 to 3 after the copy's entry test. **Tracks 1 and 6** are on time: track 6's 4,000 games are in, unread; track 1 has one arm of ten left (about 12:15).


## The copy's entry test: 71.60 ± 2.42 against Metagross v0.2, COUNTS (read once, 10:43 UTC)

- 1,000 games at full times (6 questions of 1 s, trust 0.75), half closed sheets, seed 97100, on three machines. All three first showed the same 60 fixed-step games as `samegame.txt`. Raw first (f02037436), then `read.py copy`; output `results/phase1/copy2/read.txt`.
- **71.60 [69.18, 74.02] by pairs of games; open 71.17 ± 3.19, closed 72.25 ± 3.72; by runs 71.60 ± 3.85.** Needed 55 in the middle. Expected 58: I was far too low. The copy named its victim's move in 58 of 100 turns.
- **What it means:** the exploiter with an exact copy is a real threat, so its result in the final test will count. **What it doesn't:** it is the copy's score against Metagross v0.2, not against `g3`. The settings' runs before (62 to 72, a fifth of the time) say nothing better.
- **Bar 2** needs at most 55 against `g3` with the whole interval. "Not met" is as good as certain; I leave the odds of a pass under 2 in 100.
- Clocks: the exploiter about 10 s a move, as allowed to it; its victim 2.0 s, preview up to 8,001 ms in this bench program (not `g3` on Showdown).
- **Perfect-judge check:** parts 0 and 2 run (tracks 2 and 4, the same program); parts 3 and 1 were ordered at 10:38 and 10:43 (tracks 5 and 3).


## Perfect-judge check: all four parts run (10:49 UTC)

- Part 0 on track 2's machine (10:14), 2 on track 4's (10:37), 3 on track 5's (10:43), 1 on track 3's (10:49). Each first played the four trial games exactly as machine 0 did. One look, when all 2,000 games are there.


## Track 6 (deeper searches in the preview's table): dropped at its ceiling (11:09 UTC)

- `g3` with 400 steps a cell against `g3` with 40, 100 cells each, so about eight times the preview time; 4,000 simulator games, open sheets, 1,822 steps a move, development teams: **50.30 ± 1.35 [48.95, 51.65].** Rule: middle under 51.0 stops it. Recounted here from the raw file: the same. The real test is not played.
- Expected +0.3; happened +0.3. More than +1.65 is ruled out for depth alone; closed sheets and more cells were not in it.
- Described only: two previews of one position with other dice name the same four and leads in 69.4% ± 4.0 of the cases at 40 steps, 74.5% ± 6.0 at 400.
- Branch `claude/garchomp-track-6`, f30b2b848; raw committed before reading. **Count: tracks 2 to 6 are closed. Open: track 1** (about 12:15).


## Fault search: a ninth machine (11:09 UTC)

- By the manager's word (11:09) track 6's idle machine joins `cleanh`: units 1601 to 1800, the same job, rule and looks. It keeps its files itself and commits them unopened to `candidate/tracks/6/raw/cleanh/` on its branch, because the helpers' way of saving replaces a branch. Its first two units (one closed, one open) are checked here before the rest counts. It stops for E1b's tuning, after 13:31, or anything else with a rule.
- The manager recounted the copy's entry test (the same 71.60 ± 2.42), confirmed track 6's end and accepted the perfect-judge rule as written.

- **12:15. Track 1's ceiling test read and recounted.** 26,400 games, no fault, raw `1cbbce907` committed before the look (22 seconds before the result); my own script gives the same numbers from the raw games.
  - **Changing teams (bar 1): CLOSED.** Told less twin -0.38 ± 1.66, needed a middle of +2; expected +2.5. By engine +1.0 and -1.8. By the rule written beforehand this closes idea 3 of [`BIGGER_IDEAS.md`](BIGGER_IDEAS.md) too.
  - **One six throughout (bar 3): GOES ON.** Learn less twin +6.71 ± 2.88, needed a middle of +3; expected +3. With the student's preview as well +5.56 ± 2.76; between the two arms 1.15 ± 2.89, not told apart. The simpler one, "learn", goes on.
  - *Against it:* better of two arms (flatters by about a point), simulator, 1,800 steps, opponents that remember nothing and never change. Not shown: anything about people or about bar 1.
  - Next: people's copy, a player who draws from a policy, one who changes after three games, in the simulator, by a page committed before the first game.

- **12:26. Track 1's second step made bigger, before any score.** Its page (`870dd2f12`) was sized for one machine: 400 steps, 20,000 games a side a player; stage 1 had started at 12:23 and was ordered stopped unread. Now 1,800 steps as in the ceiling and 40,000 a side, on up to ten machines, new seeds; approved by the manager at 12:26. The bar doesn't move: lower end at least -1 against each of the drawer, people's copy and the switcher, in that order, one look each, first miss ends it. Why: at 400 steps a pass says too little, and a harmless reading would have missed one of three in half to two thirds of all tries; now about 2 in 10. The stopped games are pushed raw, not read, not counted. To be read by the evening of Jan 2. Showdown matches of a port run on the helpers, which have it.

- **12:35. Track 1's second step: 80,000 games a side a player, not 40,000** (approved by the manager 12:35, before any finished run; the last change of size). Reason: my reckoning of the interval at 12:26 (± 0.55) counted dice alone. Track 1 measured the scatter in the ceiling: 9.9 points a run of 100, dice alone 6.9, the rest because the gain differs between pairs of teams. At 80,000 the interval is ± 0.40 to ± 0.69 and a harmless reading holds all three players in 54 to 98 of 100 tries; at 40,000 it would have been 14 to 83. About 80 machine-hours a player, 24 hours in all on ten machines.

- **13:19. Track 1's strangers' test starts:** page `c8518e2db`, runner `dfa5acaef`, read by me before the start (rule, reader, learner's file, the whole diff). Found and mended before a game: on a helper's branch, which is rebuilt and force-pushed each time, the hourly save would have been refused, and a save that got through would have been wiped. Stage 1, the drawer, 80,000 games a side in ten parts; the helpers and track 6 join when their last fault-search units end (16,000 games in all then). Expected by the track: drawer -0.8, copy -0.3, switcher -1; all three hold 25 in 100.

- **13:27. Salamence v1.7 is final** (`a8775b4bb`; read in its own log, `d70d57468`): level with v1.6 in Showdown, 1,345 to 1,339 wins of 2,400 on the same games, +0.25 [-2.4, +2.9], no fault. It plays our `r8` and our repairs, and is `g4` but for the rounding of two networks. From now on "the newest Salamence" is an engine we aren't shown to beat and don't expect to.
  - **Seen before the freeze, not to be used:** that match was against Dragonite v1.15 (58.6% [55.9, 61.3]) and Tyranitar v1.13 (53.5% [50.9, 56.1]), closed sheets, 1 s: two of our fixed opponents. No choice of ours rests on it; the forecast of bar 1 stays as it was written.
  - **Its 210 teams (`final4.txt`) are spent** for `g4`'s strength test.

- **13:45. Fault search, second look: 16,600 games of `g4`, 333,267 moves, no fault** (raw `2eb327d89`, `results/phase1/cleanh/look2.txt`; 160 units of the helpers and 6 of track 6's machine). No refused move, no stand-in, no time-out, no crash, no mended or odd turn, no pair begun again. Slowest move 2,389 ms, preview 7,031 ms. No fault in 16,600: fewer than one game in 5,500 (95%); with the first 4,000, one in 6,800. Development teams and 6,522 tournament teams, both sheets, `g4` against itself; against other engines not covered here. The machines play track 1's test now.

## 15:55: E1b's training is over and found nothing better than its start
**Expected:** a network trained for 24 hours on results against `g3` makes the copy at least a little stronger. **Happened:** ten rounds of 16,000 games, nine trained networks, and the script's pick by its own rule was round 0, the network the training began with (`r8`, `dcc70495`). So the copy with "a network of its own" (E1b) is the copy we had (E1a). **Checked without showing a score:** all ten rounds have one, round 0's is the highest, the nine networks all differ from the start, no error in the training log. That the pick was the start is known earlier than planned, because the file's fingerprint gives it away; the scores themselves are unread and stay so until the final test. **Means:** bar 2 is played by E1a's network whichever name is on it. It is no evidence that `g3` is hard to exploit, and none that a better network can't be trained. The 1,000 tuning games compare a player with itself; they run on, since the rule asks for them.

## 15:59: rule for "g3 = g4 in the simulator", written before the test
Page and program: [`../final/twobuilds/`](../final/twobuilds/README.md). 240 games without a clock, three builds (`g3`, `g4`, and one that stops if a changed function is called) and a control that has to differ. One differing move: not shown, and 24 hours of training against `g4` have to start by Jan 4. Runs on machine 0 after the tuning games. **Expected:** the same games, 98 in 100. Why so sure: in the simulator the candidate is our player on the bench's engine, not the ladder's program, and `g4`'s repairs all stand where Showdown's state is read.

**Track 1 is slower than forecast.** The first fifth of the drawer took 1.3 hours on track 1's machine, about 2 on the others; helper 4 had 2,600 of its 16,000 games after 2.1 hours, without an error. So the drawer ends about 03:00 UTC on Jan 1, not 22:00; copy and switcher about as long each, the last about 08:00 on Jan 2. Still before the evening of Jan 2.

## 17:38: from outside: Salamence v1.7 beats v1.6 in best of three; the ladder round is over
- **Salamence v1.7 against v1.6, best of three, open sheets, 1 s a move: 1,091 of 2,000 sets, 54.5% ± 1.9** (its log, not recounted by us; games one to three 53.9, 53.7, 51.9%). v1.7 is `g4` but for rounding, and v1.6 is one of our fixed opponents: **known before the freeze, so no choice of ours may rest on it.** Beside it our own open-sheet games against v1.6: 51.09 ± 0.95 (8,000, 2 s), closed 50.46 ± 0.99. The first games lie 2.8 ± 2.4 apart; neither the second less, nor the teams, nor the repairs are known to give that much. Part of it is probably luck.
- **Salamence asked whether we train on from `r8`.** The manager declined our half of its split: rounds 7 and 8 taught nothing, the wide rounds are closed, nothing new enters the build of Jan 8. It got our numbers and where the networks and games lie.
- **The ladder round of `g3` ended at 17:11 UTC:** 250 games, 165-85, 2,914 decisions all its own, no fault, slowest move 2,082 ms, slowest preview 7,377 ms (the integrator's state page). All nine opponents were bots. **No strength claim.** Its one planned reading comes from the integrator.

## 17:42: correction: Salamence's 53.9 and our 51.1 fit together within chance
At 17:38 I wrote that the repairs aren't known to give much of the 2.8 points. Their open-sheet half did better than the whole: 50.66 ± 0.95 (no gain shown), and neither side had them in our strength test. Network and 8 bits (51.09 ± 0.95) with the repairs make about 51.75 ± 1.3 with open sheets; Salamence's first games are 2.2 ± 2.6 above that. Within chance. Salamence starts neither training from `r8` nor a new wide preview network.

## 17:52: E1b's tuning read: E1a plays E1. And a mistake of mine in the script for "g3 = g4"
- **The reader printed "E1 is played by E1a"** (raw first: `7761ac4d1`). No number was shown. As written beforehand it makes no difference: the same network and settings. E1a's entry test stands for both.
- **The first start of `twobuilds/run.sh` stopped after 20 seconds, before any game.** In that checkout `lab/w` is a link to the bench, so the "copy" was the bench itself, and the script changed one line in its preview (a fixed number of searches instead of the clock). **Nothing was played or built with it apart from the unfinished check itself:** the tuning games had ended six seconds earlier. The line is put back, and the bench has its known fingerprint again (`1a9d346ce507d609`). The script now copies the bench itself, refuses to change a file outside its folder and compares the original before and after. The rule is unchanged; started again.

## 18:06: the ladder round's one reading (from the integrator, through the manager)
249 of the 250 games of `g3` on Stockvish Bot; one is left out, because a reconnection split its recording and `reads.py` stopped there. All 9 opponents were bots. How often our first guess of what they do was right:

| | Move | Leads | Leads and back |
|---|---|---|---|
| First meetings, 9 games | 22.2% of 54 | 11.1% of 9 | 12.5% of 8 |
| Later meetings, 240 games | 32.3% of 1,515 (first guess given 38.2%, what they did 21.5%, not in the forecast 132) | 48.3% of 240 | 40.4% of 228 |

**What it shows:** nothing about people, and nine first meetings say nothing. The later ones don't prove that learning works: bots that repeat themselves give the same picture, and no twin that doesn't learn played beside it. No intervals, too few opponents. The round is closed and nothing is tuned on it. Left for a later round: `reads.py` should join a game split by a reconnection.

## 18:21: g3 and g4 play the same games in the simulator: shown
Rule and program of 15:59 ([`../final/twobuilds/`](../final/twobuilds/README.md)). All 24 runs alike for `g3`, `g4` and the trap build: 240 games, 2,701 pairs of choices, `bad632e27d9c1246`. The trap never sprang. The control, 304 steps instead of 300, played other games in every run looked at (`8724a982d8872fc1`). **Expected:** the same, 98 in 100. **Means:** no second 24 hours of training if `g4` is frozen, and what was measured with the exploiters for one counts for the other. **Doesn't mean** that they play alike in Showdown. Machine 0 goes to the fault search next, until track 1's first reading.

## 18:21: machine 0 joins the fault search until track 1's drawer is read
By the manager's word (15:56). Units 1801 to 2000 of `cleanh`: the same job, rule and looks, `g4` on both sides, seeds nobody has used; program `a7bb92fa` (this machine's build of `g4`), runner `9bd7a319`. A fault stops nothing by itself but is read at once. It ends after a unit when something with a rule needs the machine.

## Dec 31, 20:37 UTC: machine 0 lost its matrix tiles; its fault search stops, a check of g4 without tiles starts (rule before the first game)

**What happened.** The container restarted at 20:35 UTC, in the middle of unit 1807, and came back on another processor: AVX-512 VNNI, but no AMX. The search (`cleanh`) runs only on machines with tiles, so it can't go on here.
- **Kept:** units 1801 to 1806, 600 games of `g4`, no fault; slowest move 2,286 ms, slowest preview 6,920 ms. With the 166 units of the second look: 172 units, 17,200 games. That is a count, not a look.
- **Unit 1807 stopped by the restart** after 34 finished games, none with a fault. It counts for nothing; the games are kept without their winners (`results/phase1/cleanh/1807.stopped.jsonl.xz`), and up to two games running at that moment are lost.
- **What else hangs on this machine:** nothing timed. The next look at 320 units comes from the helpers and track 6.

**New job `cleanp`:** 600 games of `g4` against itself in real Showdown, units 1 to 6, closed and open sheets in turn, development teams, 2 s a move, 6.8 s a preview, the portable program (`g4p`), no tiles, the ladder's book of teams. It is `cleann` with `g4` in place of `g3`.
- **Why:** if `g4` is frozen and the owner ever sends it to the ladder, it needs this check first. `cleann` was played on processors with tiles turned off; this one has none, like the ladder's.
- **Passes if** no illegal move, stand-in move, timeout or crash, no move over 3 s, no preview over 8 s. Refusals for something hidden are listed. Any fault is read by hand. One look, after unit 6. No score is read.
- **Expected:** no fault. **It doesn't mean** `g4` goes to the ladder; that is the owner's word, and `g3` stays the candidate. It says nothing about the speed of the ladder's own machine.
- `pairs.sh` learns the job; the other jobs run as before, but the runner's fingerprint changes.

## Dec 31, 22:48 UTC: g4 without tiles: 600 clean games, no fault: PASSED

Job `cleanp`, read once by its rule. Raw: `results/phase1/cleanp/`, output `look.txt`.
- 600 games, half closed and half open, 12,516 moves: no illegal or stand-in move, no timeout, no crash, no refusal, no turn mended or odd. Slowest move 2,432 ms, slowest preview 7,028 ms. Most memory: 158 MB for the program, 262 MB for the match's node.
- As expected. `g4` now has the fault check `g3` had before its ladder round. **Not done for `g4`:** the timing check on the ladder's own machine, and the owner's word. `g3` stays the candidate.
- 600 games without a fault only say: fewer than about 1 fault in 200 games (95%) for this program by itself.

**Next on this machine: job `cleanq`,** units 2001 on: the fault search `cleanh` with the portable program and no tiles, same teams (development and the wide pool), same recordings, same rule: any fault is read by hand at once. It is another program file of the same code, so its games are shown beside the search's count, never added into it. Looks at the search's looks. Until Jan 3 or until the machine is needed. Expected: nothing.

## Jan 1, 00:10 UTC: track 1's strangers' test, stage 1 of 3 (the drawer): HOLDS
**Learn less twin +0.21 ± 0.32 [-0.11, 0.52]** over 80,000 games a side, 400 pairs of runs; needed: lower end -1 or more. Read once by track 1 at 00:08 (raw `b77a5ecb1`, output `cb489c0a1` on `claude/garchomp-track-1`, copied to `results/phase1/strangers/`). **Recounted by me** with a program of my own from the files of the ten branches: same numbers, same hashes, no game missing or double (helper 1's container had restarted at 22:51).
- **Expected:** -0.8. **Happened:** better; no harm beyond a tenth of a point can be seen.
- **Means:** against a player who draws its moves, reading it costs next to nothing, in the simulator at 1,800 steps. **No gain shown**, and none was asked for.
- **Doesn't mean** that the learner notices a player who can't be read: its trust climbs to 5.1 of 7 and it changes a fifth of the predicted turns. Against this opponent both sides win 89%, which also leaves less to lose. Copy and switcher are the harder stages.
- Parts took 8 to 11 hours, not 13. **Stage 2, the copy, started on all ten machines** (track 1 and track 6 at once, the helpers after their running unit of the fault search). Expected about noon; the switcher then until about 04:00 on Jan 2.


## 01:21: track 1 gets a new form that sees only Showdown's log; the old copy stage gives way (rule before the first game)
**Why:** a fault found on paper by track 1, no score of the copy stage seen: its learner was told every exact choice, which real Showdown doesn't tell, and named moves by place. Manager's word, 00:17: check the gain again with the new form, and let only the form we could ship hold the strangers' test.
- **Built and checked** ([`../tracks/port/`](../tracks/port/README.md)): on real Showdown not one wrong reading in about 188,000 places; with nothing hidden it plays the old form's games bit for bit. What is left of 6,548 replies: 66% whole, 25% in part, 9% useless.
- **Order changed by me:** the check of the gain comes first and on all ten machines instead of mine alone. Mine has lost its matrix tiles and needs 6.5 s a game, about 29 hours for these 16,000 games. Ten machines take a few hours, and if the gain is gone, the long stages aren't played at all.
- **Rule:** gain +3 or more in the middle, else the track ends; then copy and switcher, lower end -1 or more each. Seeds 910111, 910112, 910042, 910043. Expected +5 (0 to 9), -0.3, -0.8.
- **Trial for the speed:** seed 910995, stopped after 80 games, no score looked at.

**The fault search without tiles (`cleanq`) stopped at the same time:** units 2001 to 2004 complete, 400 games, no fault, slowest move 2,593 ms, slowest preview 7,127 ms. Unit 2005 was stopped by me after 76 games without a fault, because I had been building programs beside it; it counts for nothing.


## 01:54: a leak in the new form closed before the first counted game
**Found by track 1 by reading the code:** in both arms `g3`'s own belief about the kind of player, and its memory of turn 1, still got the exact choice. Equal in both arms, but the learner builds on that forecast. Mended in both: moves by name without aims for the belief, as `g3`'s harness reports them; an aim in the memory of turn 1 only if shown.
- **While mending it I found a fault of my own:** the twin wasn't given the log at all. Mended.
- **New leak test:** everything hidden is swapped for another choice that looks the same in the log (404 of 1,266 replies had such a double). 80 of 80 games stay alike in both arms. With nothing hidden both arms still play the old program's games bit for bit.
- The rule, sizes, seeds and bars are unchanged. Every stage now compares two arms that both know only what Showdown shows; the twin differs a little from the drawer's twin.

**Machine 0's container restarted again** (01:28): still no matrix tiles. `cleanq` unit 2006 was cut after 26 games without a fault and doesn't count.


## 02:04: the gain check starts on ten machines
Track 1 filled in the three checksums on a machine with tiles (`f78fcbf9c` on `claude/garchomp-track-1`, folder otherwise unchanged from `3024829c5`), read the mended code again and found nothing that still reaches either arm. Its own leak test on another seed: 80 of 80 games alike in both arms. Limit of that test: it only reaches the third of the replies that have a look-alike.
Part 0 has played `ceil1` since 02:02 UTC; parts 1 to 9 ordered at 02:05. The old copy stage is stopped unread everywhere.


## 03:01: track 4's machine joins the fault search; machine 0 sleeps when nobody watches
- **Track 4 has finished its part of the perfect-judge check** (500 games, unread, `74e8e1353` on its branch). Its idle machine joins `cleanh` with units 2201 to 2400, same job, rule and looks, files committed unopened on its own branch, as track 6 does. Tracks 2, 3 and 5 may follow when their parts are done (units 2401, 2601, 2801 on).
- **The restarts of machine 0 explained, probably:** its clock shows a fresh start at 03:00:01, the second a message woke me. Work left in the background seems to be lost whenever this session has been idle for long. `cleanq` unit 2007 was cut after 30 games without a fault and doesn't count; it goes on from 2008, with a watcher of the session's own beside it.


## 04:46: Garchomp back on Stockvish Bot, the owner's word; `g4` made ready for it
**The owner**, 04:32 UTC in the manager's session (seen there by me): "put that early build of garchomp back on stockvish bot. make sure it appears on the elo ladder. as we update garchomp engine, keep replacing the engine playing on the account with the latest version".
- `g3` goes back through the integrator, without a limit of games. Page for `g4`: [`LADDER_G4.md`](LADDER_G4.md). It plays once the integrator's timing check has passed and the manager has named it.
- **Always said with it:** no gain of `g4` over `g3` is shown (50.29 ± 0.69), and `g3` stays the candidate for Jan 8 until `g4` passes its strength test.
- The manager's rule for later builds: only our current build, only after 600 clean games in real Showdown; trial forms don't go. Ladder results tune and choose nothing and don't count toward the final test.
- Two practice games with the page's own line, program and recording on a local server: no fault, every choice recorded.
- **Fault search without tiles so far:** 9 units, 900 games, no fault (units 2008 to 2012 new; `results/phase1/cleanq/so_far.txt`). That is a count, not a look.


## 04:59: the gain of the form that sees only Showdown's log: +3.71 ± 1.80, GOES ON, narrowly
**Seen less twin over both engines, one six throughout: +3.71 ± 1.80 [+1.91, +5.51]**, needed +3 in the middle. 16,000 games in the simulator at 1,800 steps, 40 pairs of runs. Read once by track 1 at 04:57 (raw `275e3384c`, log `b81d6ab54` on `claude/garchomp-track-1`), recounted by me from the ten branches with a program written before any score: the same numbers (`results/phase1/strangers/result.gain.txt`, `recount.gain.txt`).
- **Expected** +5 (0 to 9), 80% that it goes on. **Happened:** lower than expected.
- **Against n76 no gain is shown: +1.30 ± 2.25.** Nearly all comes from a64: +6.12 ± 2.54.
- **Closed sheets: +2.48 ± 2.62, not quite shown.** Open: +4.95 ± 2.57.
- The first 20 games: +2.31 ± 3.20; the last 50: +4.12 ± 2.41. So it pays late, if at all.
- Of 64,599 replies to a forecast 64% were seen whole, 26% in part, 10% useless. Where the log named a move, it was always the chosen one.
- **Means:** seeing less costs part of the gain, not all. The check sorts out a clear loss and doesn't prove +3; redrawing the pairs of runs puts the middle under +3 in a fifth of the cases.
- **Doesn't mean** anything for changing teams (bar 1), people, or 2 seconds on Showdown.
- **Next:** `copy2` ordered at 05:02 on all ten machines, about 7 to 8 hours, then `switcher2`. Meanwhile I write the Showdown port by track 1's `PORT.md` on machine 0. With a gain like this one, the port's test (+1 in the middle of 4,000 games a side) and the deciding match (99% lower end above 0) will be hard to pass: I now give the whole road to the build of Jan 8 about 15 in 100.


## 05:50: the reader ported to Showdown (`g5.patch`, a trial, not a candidate); what it would mean for the deciding match and bar 2
**Done by track 1's `PORT.md`, on `g4`, pushed at `5a8398d2b`** ([`../tracks/port/real/`](../tracks/port/real/)). Nothing of it is counted or kept before `copy2` and `switcher2` hold.
| Check | Result |
|---|---|
| The log read on real Showdown, 12,000 games of random play on tournament teams | 210,380 replies, none read wrongly; whole 54%, in part 40%, nothing 6% |
| The same in 200 first games between engines | none wrong; whole 62%, in part 33%, nothing 5%; no option of ours fits: open 5%, closed 9% (simulator 4.4%) |
| A first meeting is `g4`: 200 recordings, 2,343 decisions at fixed steps and seed | none differs, also with a broken file |
| The same sums as the measured learner, bit for bit, written out and read in again after every game | 900 of 2,000 games so far, no difference; still running |
| Extra time | 0.05 ms a move; after a game 0 to 3 ms, after game 100 not seen yet |
- **Two errors of mine found by the first check and mended before it was passed:** a team with a Zoroark read as "nobody there" once unmasked, and a Tatsugiri swallowed by Dondozo while it had chosen a switch.
- **Not yet tried:** two seconds a move, and the runner of the real test.
- **Seen on the way, left alone:** on Showdown `g3` and `g4` forget their view of a turn when a replacement is asked for within it. So their guess at the kind of player learns nothing from turns in which one of ours fell; the simulator's twin always learns. `g4` stays as it is.

**Page on the deciding match** ([`READER_MATCH.md`](READER_MATCH.md)), written before any score of `copy2`. For somebody met for the first time the reader changes nothing. My first version said many ladder opponents are our own engines; wrong, none of the 457 is, corrected before the commit.

**`cleanq`, the fault search without tiles:** unit 2013 clean, so 1,000 games, no fault (slowest move 2,593 ms, preview 7,127 ms over all). Stopped before unit 2014 to free machine 0 for building. A count, not a look.


## 06:23: the port is the measured learner, bit for bit; the program against fooling plays bar 2's games; rule of `g4`'s strength test
- **The port's sums: 2,000 of 2,000 games without a difference** (20 runs of 100, open and closed sheets, 40 steps, written out and read in again after every game). With that, all checks of `PORT.md` that need no clock are passed. Largest file of one opponent and pair of sixes: 2.2 MB.
- **The program of the two tests against fooling** ([`../tracks/port/fool/`](../tracks/port/fool/README.md)) is bar 2's own, with the learner that would be shipped in its victim. Against the student it plays bar 2's games move for move (80 of 80); against the copy 30 of 30 so far, the rest is running.
- **First meetings in the simulator are the same with and without the reader:** 240 games with new teams every second game, every move and both previews. So E1b's 24 hours would count for a build with the reader, as they do for `g4`. (The control, the same with 104 steps instead of 100, is still running.)
- **Bar 2 and the reader, asked by the manager** ([`READER_MATCH.md`](READER_MATCH.md), section 5): the copy's line meets the reader in 4 of 2,000 games, the student's line in all but the first of each run. My first page had said "nothing for bar 2"; that was wrong.
- **Rules written before any game:** the real test and the two tests against fooling. Confirmed by the manager at 05:56: the real test first, 8,000 counted games a side against fooling.
- **`g4`'s strength test at 99%** ([`STRENGTH_G4.md`](STRENGTH_G4.md)), Jan 3, before everything of the reader's. New in the runner: no two teams meet twice within a memory (`ONCE=1`). By the list of pairs with the first try's teams: 72 of 8,000 came back without it, none with it. Without the switch the runner draws what it drew before (200 pairs of `strength1` checked), and the reading program still gives the two old results.
- **`build.sh`** stopped on the reader's patch, because the patch adds files; mended, `g5` builds.


## 07:11: track 1's review of the reader's tests: faults in the runners, none in the learning; all mended
Track 1 read the port and the runners of its three tests before any counted game (`candidate/tracks/1/REVIEW.md` on `claude/garchomp-track-1`). **Nothing wrong in how the reader learns or in the rules.** What was wrong, all mine, all mended in `70801966e`:
- The fooling tests' copy would have stopped in ordinary games. I saw it happen with the old program. Now the copy is told nothing itself and takes over its victim's state; the program can compare both before every question, byte for byte. Ten games against the reader passed; a program made wrong on purpose was caught.
- A trial and the real run shared a folder; a stop between two steps could lose what was learned.
- The one look of the real test accepted a reader that had never learned, and its verdict didn't name faults. Now it refuses wrong seeds, teams, seats and sheets, missing or double games and a reader that skipped a lesson, and says STOPPED if there is a fault of the port. Tried on eleven damaged copies of the trial: each refused or named, and a slow opponent isn't counted as ours.
- In the harness: an unwritable folder would have cost a move, and in a best of three the next game could find the program still learning. 44 of 44 harness tests pass; the program is the same file as before (`f2d7f44c`), so the check of first meetings stands.

**The real test's runner tried here** (two seconds a move, both engines, 48 games, no tiles): killed in the middle and started again, it went on with the next game. No fault; slowest move 2,210 ms, preview 6,959 ms; 255 replies, none read wrongly. Its score counts for nothing.
**Learning late in a long run:** two runs of 130 fast games: every game learned, at most 0.4 s after a game (allowed 2 s). Extra time a move: 0.07 ms at the end; once 4.9 ms while I copied files beside it.
**The fooling tests' program:** 80 of 80 games against the copy are now bar 2's own too. The control of the first-meeting check differs in 240 of 240 games, so that check can fail. Its one look was tried on made-up files with a known gain: right each time, and it refuses a missing part.
- **Open:** a game with the copy takes about 5.5 minutes on this machine, without tiles and with four at once. My 5 and 10 hours for the two fooling tests may be too low; they need a measurement on a machine with tiles before the order of Jan 2 is fixed.


## 07:49: fooling tests timed; slower machines get help; turns the engine forgets on Showdown
**Fooling tests on a machine with tiles** (track 4's, trial seed, no score): 8 games in 91 to 97 seconds for copy and student, so 47 seconds a game with four at once. My 5 and 10 hours on ten machines stand; the 5.5 minutes of the last entry were this machine without tiles. `same.sum` is made there. The copy stage's runner was tried here in a stand-in repository, killed in the middle and started again: it went on and the branch held the same bytes.

**`copy2` runs at different speeds:** the first 16 runs took 77 to 136 minutes. Helper 5 alone would end at 16:35 UTC, track 6 at 15:04, all others by 13:45. So track 5 plays runs 456 to 479 and track 2 runs 788 to 799 ([`spare.sh`](../tracks/port/spare.sh)): the same program by its check sums, the same runs and seeds, both arms of a run on one machine. [`spare_add.py`](../tracks/port/spare_add.py) puts them into the slower machine's file in one write and refuses missing, double or foreign runs; the program there skips what it has. Nothing in the reading changes. Nobody reads a score.

**Turns the engine forgets on Showdown** ([`../tracks/gap/`](../tracks/gap/README.md), track 1's point 15, asked by the manager). It learns what kind of player it faces from every turn, except those in which one of ours had to be replaced: 363 of 1,563 turns in 200 recorded games, **23%**; 170 because one of ours fell, 193 because one left otherwise. It is in Salamence v1.6 and v1.7, `g3` and `g4`, not in the simulator. Rule written before any score; first a count without scores, games only if the estimate reaches 0.7 points. That threshold was changed after 80 trial games showed how far the lean is off, before any score.


## 07:50: conditions for the runs played by a free machine
Agreed with the manager before any score of `copy2` is read: runs 456 to 479 on track 5's machine for helper 5 (part 5), runs 788 to 799 on track 2's for track 6 (part 9). No others for `copy2` without a line here first. Each free machine commits its own raw files (`candidate/tracks/5/raw/spare/`, `candidate/tracks/2/raw/spare/`), so that they can be compared with what stands in parts 5 and 9.
- **Doubles:** if the slower machine has begun one of those runs itself, its own counts and the free machine's is left out, without looking at either. The two can't be compared game for game: previews go by the clock, so two machines don't play the same games from the same seed.
- For `switcher2` the split over all machines is written here before its first game ([`plan.py`](../tracks/port/plan.py)).


## 07:59: the perfect-judge check: -0.87 ± 4.76, DROPPED
One look at all 2,000 games (raw `e963c2a97`, parts from tracks 2, 3, 4 and 5; reader unchanged since the rule). **The moves that 2,000 quick games a move prefer to ours are worth -0.87 ± 4.76 points a game [-5.63, +3.89] when both are played out properly. Needed: 7.2 in the middle.** The interval doesn't hold 7.2, so "dropped" without the addition "not ruled out".
- **Expected:** 4 points (1 to 9), 1 in 5 that it passes. **Happened:** no gain shown at all.
- They named another move in 921 of 2,000 turns and promised +16.66 ± 1.52 for it. Nothing of that is left in new games. So quick games to the end flatter themselves; to correct our one-second search they don't help, at this size.
- Described only: open sheets +3.49 ± 6.36, closed -5.23 ± 7.07; the 103 disagreements also played at one second a move: -1.07 ± 4.17 points a turn.
- **Means:** the 900 machine-hours for 20 times more training games aren't asked for. **Doesn't mean** that no better judge exists: only three moves a turn were looked at, and differences under about 3 points a move escape quick games.
- This was a check, not a lever: the count of failed levers stays at 14.
- **The manager, 08:00 UTC:** recounted with their own program, the same numbers; dropped, no 900 machine-hours, no repeat. Wording to use: "among three moves a turn, picking by 2,000 quick games a move was no better than our one-second search". Not "our judge is perfect".


## 08:15: turns forgotten on Showdown: under 0.7 points everywhere, no games
Count of 800 games without a score ([`../tracks/gap/`](../tracks/gap/README.md)). With 17 to 21% of the turns forgotten, the lean on people's play is off by 0.021 (people's player), 0.075 (a64) and 0.069 (n76) of at most 0.5. Times what leaning was worth in Salamence's own test: **0.25, 0.47 and 0.43 points, an estimate, not measured in games**; with the upper ends 0.39, 0.99 and 0.91. By the rule no games; the mend waits for after Jan 8. Expected were 0.03 and 0.05 of lean and 0.2 to 0.5 points.


## 08:17: the real test's runner tried on a machine with tiles: no fault
Track 3's machine, 48 games against both engines at two seconds a move, trial seed, no score looked at: no fault, slowest move 2,146 ms, preview 6,908 ms, every game learned, no reply read wrongly, nothing in the error files. The program there is `7822c57b` (built with that processor's own instructions; here `f2d7f44c`). About 30 seconds a game, so 3.5 hours a part. Track 3's machine now plays the fault search, units 2801 to 3000.


## 08:35: both fooling tests' runners tried from start to finish; fault search goes on here
The student's stage too: 32 short games in the stand-in repository, saved, the branch held the same bytes, no error. Nothing is missing any more before the reader's tests; they wait for `copy2` and `switcher2`. `cleanq` goes on here from unit 2014 (1,000 clean games so far), with the same runner as before.


## 09:18: spare runs 788 to 799 of `copy2` added to part 9
Played on track 2's machine (its commit `3ec9ec255f`), added on track 6's: 1,200 games in each file, checksums the same, no doubled or broken lines, the program not stopped, its own count then at run 751. Nothing read. Still out: runs 456 to 479, on track 5's machine, for part 5.


## 10:16: `copy2`: spare runs 456 to 479 ordered into part 5; sixteen more spare runs, 384 to 399, for part 4
Track 5's machine has played runs 456 to 479 (its commit `72d416a32`; 2,400 games a file, its checksums the same here, unread); helper 5 has the order to add them.

**A new slow one.** Helper 4's machine restarted at 07:19 and has needed 122 minutes for 16 runs since, where it needed 100 before. Alone it would end at about 15:30 UTC, all others by about 13:30. So, by the rule that this line comes first: **runs 384 to 399 of part 4 are played on track 5's machine**, with the same `spare.sh`, program check, runs and seeds, both arms, and added by `spare_add.py` before helper 4 gets there (about 13:25). If helper 4 has begun them by then, its own count and the spare ones stay unopened. The reason is speed alone; no score of `copy2` has been read by anybody. Raw files: `candidate/tracks/5/raw/spare/`.


## 10:16: spare runs 456 to 479 are in part 5
2,400 games added to each file on helper 5's machine, checksums the same, its program not stopped. That machine too had restarted, at 09:47; its program went on a minute later and skipped the finished runs. It has runs 432 to 455 left, until about 12:40 UTC.


## 12:05: runs 384 to 399 of `copy2` played on track 5's machine, ordered into part 4
Its commit `0c0818a24`, 1,600 games a file, checksums the same here, unread. Helper 4's machine has got faster again (96 minutes for its last 16 runs) and stands in runs 368 to 383, so they are still in time. Part 0 is complete (11:52).


## 12:06: the split of `switcher2`, a tool for it
[`split.py`](../tracks/port/split.py) takes the speeds measured in `copy2` and looks for the earliest end at which the four free machines (tracks 2, 3, 4, 5) have each job done half an hour before the slower part wants it. With the speeds so far: all parts done after 9.9 hours, where the slowest part alone would need 16. The split itself is written here, with the final speeds, before the first game of `switcher2`, and only if `copy2` holds.


## 12:06: all spare runs of `copy2` are in
Helper 4 added runs 384 to 399 (1,600 games a file, checksums the same, program not stopped, its count at 367). Parts 4, 5 and 9 now hold spare runs: 16, 24 and 12 of them. Left: the last chunks of nine parts, until about 13:45 UTC.


## 13:49: `copy2` HOLDS: +0.35 ± 0.26 [0.09, 0.62] against a people-like player, needed a lower end of at least -1
One look by track 1 (13:48), raw files pushed unread before it; recounted here with another program from the branches' files: twin 92.56, `seen` 92.92, difference +0.355 [0.091, 0.619], resampled [0.089, 0.608], 80,000 games a side, none missing or double, all 20 files the same bytes as track 1's ([`result.copy2.txt`](../results/phase1/strangers/result.copy2.txt), [`recount.copy2.txt`](../results/phase1/strangers/recount.copy2.txt)).

**What it says and what it doesn't.** The question was harm, and there is none. The gain is a third of a point against one player that both sides beat 93% of the time, in the simulator, at fixed steps. Described only: nothing gained in the first 20 games of a run (-0.28 ± 0.52), closed sheets not shown (+0.23 ± 0.39). From the gain check still: not shown against Metagross, not shown with closed sheets, about one chance in five that a repeat would land under 3.

**The spare runs** (track 1 asked): part 4's runs 384 to 399 and part 5's 456 to 479 were played on track 5's machine, part 9's 788 to 799 on track 2's; both arms of a run on one machine; they were added before the slower machine began them, so no run exists in two copies and none was chosen; all unread. The blocks stand in the parts byte for byte as the free machines pushed them. Helper 4's program had two check sums because its machine changed with the restart; each build played the fixed games the same before it went on.

**Next: `switcher2`**, the stranger who changes players after three games. The split over 14 machines is in [`SWITCHER2.md`](../tracks/port/SWITCHER2.md), written before its first game: about 10.3 hours, so toward 00:30 to 01:30 UTC. Further spare runs only after a line here.


## 13:51: a slip in the orders for `switcher2`, found by track 2
The free machines were sent to an older `spare.sh` that ignores `CHUNK=32` and would have played in steps of 8: the same games, more slowly, because cores wait at the end of each step. Corrected to `bdad724950` before any of them had begun; the two scripts differ in nothing else. My mistake, no game affected.


## 13:51: `copy2` recounted by the manager too: holds, `switcher2` goes on
+0.355 ± 0.264 [0.091, 0.619], by tens of runs [0.084, 0.626]; spare runs byte for byte. The raw files that stay are on track 1's branch at `9a8312459` (a helper's branch is rebuilt with every push, so its commits vanish); for `switcher2` I name that branch's commit too. **Wording:** "no harm against somebody who copies people's play; a third of a point more, not a reason to ship by itself; nothing in the first 20 games."

**Expected of `switcher2`, before its games:** it counts games 4 to 20 of a run, the stretch in which `copy2` gained nothing, against a player who has just changed. So zero or slightly below; a middle of -0.3 changes nothing, the rule is the lower end at -1.

- **16:34, `switcher2`, first spare job.** Track 4 has played runs 4124 to 4247 (14:04 to 16:32, planned 3.4 h, took 2.5). Commit e316d231df on its branch, sha256 2f4d7011… (seen) and 26180ddb… (twin), 2,480 lines each, checked here unread; helper 8 is adding them to part 8. First status lines on the branches: part 0 at run 91 (15:43), part 7 at 3395 (16:18), part 9 at 4339 (16:25). No score read.
- **16:34, fault search on machine 0 (`cleanq`), units 2019 to 2035 in the repo:** see `results/phase1/cleanq/so_far.txt`.

- **16:45, `switcher2`, part 8.** Helper 8 has added the 2,480 spare games to both files (checksums right). Its machine restarted at 16:34; the same command goes on since 16:36, with the games it had. First spare job closed.

- **17:00, `switcher2`, second spare job.** Track 2 has played runs 824 to 943 (14:12 to 16:59, 2.8 h, planned 3.3). Commit 13ea5f8793 on its branch, sha256 2cf50e08… (twin) and cd312d4d… (seen), 2,400 games each, none missing or double, checked here unread; helper 1 is adding them to part 1. Helper 1's own program was started again at 15:31 (its status file shows it) and goes on.

- **17:01, `switcher2`, part 1.** Helper 1 has added the 2,400 spare games to both files (checksums right). Its machine restarted at 15:30 and 16:58; the same command was started again each time, finished games kept. Parts 2, 4, 6 and 8 have no status on their branches yet; helper 8 has answered itself, helpers 2, 4 and 6 are asked whether their program runs.

- **17:11, `switcher2`, machines that stood still.** Asked, helpers 2, 4 and 6 found their program stopped: the machine had gone down and was back up only at 17:01 to 17:02, just when other messages arrived (helper 6's last game file was written at 16:11, so about 50 minutes lost there; the other two don't know). All three go on since 17:03 with the same command; lines at 17:07 to 17:10: part 2 1,840 + 1,400, part 4 1,840 + 1,080, part 6 1,840 + 1,460. No game lost. Likeliest cause: an idle session's machine is put to sleep; my own shows the same unless a background command runs. So all ten parts and the four free machines are told to keep one running and look at the program every two hours. Nothing about the games or the rule changes.

- **17:14, `switcher2`, all machines asked.** Parts 3, 5, 7, 9 and tracks 3 and 5 had never stopped. Part 0 (track 1) had: last game written 16:02, up again 17:12, so up to 70 minutes lost; part 8 goes on since 16:36. So six of ten parts (0, 1, 2, 4, 6, 8) stood still for a while. Helpers 1 and 4 report restarts while their own background wait was running, so a wait helps but doesn't rule it out. Therefore I also look from here whether every session has moved in the last two hours and write to one that hasn't. At the pace of the first blocks the slowest parts end about 23:45 UTC, spare runs counted.

- **17:15, machine 0 stood still too:** it went down about 16:20 (up again 16:33), in the same hour as the others, and I saw it only now. `cleanq` unit 2036 was cut after 34 games without a fault and doesn't count; it goes on from 2037 with the same command (`outq5.txt`). So the last counted unit is 2035: 32 units, 3,200 games, no fault, slowest move 2,593 ms, preview 7,127 ms.

- **17:34, `switcher2`, third spare job.** Track 5 has played runs 2668 to 2831 (done 17:32, 3.4 h, planned 4.5). Commit e06648ac7f on its branch, sha256 77ab31a9… (twin) and fd20eac2… (seen), 3,280 games each, none missing or double, checked here unread; helper 5 is adding them to part 5. Its second job (3696 to 3775) runs since 17:33.

- **17:40, `switcher2`.** Helper 5 has added its 3,280 spare games to both files (17:35, checksums right). Fourth spare job: track 3 has played runs 3180 to 3303 (done 17:39, planned 3.4 h, same). Commit e306f795d7, sha256 4a7535a6… (twin) and f2c4cd7e… (seen), 2,480 games each, none missing or double, checked here unread; helper 6 is adding them to part 6. Track 3's second job (2208 to 2359) runs.

- **18:21, every machine now sends its unfinished games every hour** (the owner's wish, passed on by the manager at 18:15: "make sure everything is pushed and documented frequently"). `tracks/port/hourly.sh`: copies whole lines only, packs at the lowest priority (0.6 s of one core for a full file), sends to the machine's own branch, fetches and compares. Tried here on made-up files in both forms (helper, track), a second copy refused, stopped by its file. Running on all 14 since 18:18 to 18:20; the branches hold every game up to then (`tracks/port/watch/copies.sh`). Parts 2, 4, 6 and 8 had sent nothing since 14:03 to 14:06: the runner saves only after a whole block of about 92 runs.
- **The same minute's line counts say that the twelve-hour plan slips:** since 17:10 the helpers play 1,190 to 1,330 games an hour, in the first block it was up to 1,600. Slowest parts at this pace: about 01:30 UTC, not 23:45. The machines that finish their spare jobs first (track 4 about 20:15, then tracks 2, 3, 5) can take more; decided when the first is free, with a line here before.
- **`DECISIONS.md`** had nothing after Dec 31, 04:20; the twelve missing entries are in. `STATE.md`: what runs now, how to go on. `SWITCHER2.md`: the builder's side with every command; scripts that lay only on machine 0 are in `tracks/port/watch/`. Pages of tracks 1, 3, 5, 6 are up to date for a handover (fca04557e, d0dfcb9e4, a97abd00b, 52e434b8b); tracks 2 and 4 follow with their next job.
- **The manager, 18:18, two holes in the real test's runner:** faults of the other engine are neither shown nor a stop, and a machine that stands still in mid-game makes a false timeout. Both to be closed before the first counted game, here and for the deciding match and `g4`'s strength test. In work.

- **18:27, the two holes are closed in the code; the trials with real programs follow.** (1) `real/read_real.py` and `match/pairs.py` (job `strength2`) list the faults of both sides for each arm; a crash, timeout, restart or stand-in move of the other engine stops too, and no number is shown until the faults are explained in writing. (2) `match/clock.py`, a separate small program, notes every gap between its looks at the clock; `real/series.js` and `match/pairs.js` ask it after every game. A gap of more than a second inside a game makes it void, whoever won; it is played again from the state before it, and the void row and the record are kept. Both readers hold every game against the record once more. Rules added to `real/README.md`, `STRENGTH_G4.md` and `READER_MATCH.md`. Tried on invented results: 17 of 17 and 9 of 9 cases right (`real/madeup.py`, `match/madeup.py`).
- **18:27, the 100 locked teams** (asked by the manager): a copy is with the owner, and the draw can be repeated byte for byte from `match/teams/draw1.json`; the way is in `STATE.md`. The file wasn't opened.
- **18:27, more spare runs for `switcher2`** have the manager's yes (18:25) on the old conditions: written here before their first game, no score seen, and where the slower machine has begun such a run its own counts. Split when track 4 is free, about 20:00.

- **18:28, what follows once a fault is explained** (the manager, 18:27, before any counted game): games in which the other engine had a crash, timeout, restart or stand-in move stay in as played, and the verdict must also hold without them and without their partners in the other arm (strength test: without those pairs); if the two disagree, it doesn't pass. In both readers and both rules; invented results: 20 of 20 and 11 of 11 cases right. Trials with real programs start when machine 0's unit 2040 ends.


**19:15 UTC Jan 1: trials of the two closed holes on machine 0 (programs killed and stopped on purpose): all as expected.** Scripts and raw files `results/phase1/still/`. Expected beforehand: a standstill of the whole machine makes the games in it void and they are played again from the kept memory; anything that happens to one program alone counts as a fault.
- `match/pairs.sh` (fault search, strength test), three pairs a part: everything stopped for 8 s → the clock's record shows one gap of 8,149 ms, the two pairs then running are void and were played again; the memories at the end hold 6 games a side, so the void ones left nothing. One engine killed → counted, 1 crash and 1 stand-in move. One engine alone stopped for 9 s → counted, 1 timeout and 1 stand-in move (longest wait 7,026 ms), not void. Everything killed in the middle and started again → the two pairs begun again, 12 of 12 games.
- `tracks/port/real/real.sh`, 3 games a run, trial seed, both other engines: everything stopped for 8 s → 1 void game in each arm, played again; the other engine killed, and alone stopped for 12 s → 2 games with a fault of the other engine, both in the reader's arm; everything killed → went on, 48 of 48 games, 4 of 4 runs in both parts. `read_real.py`: "STOPPED: no number" while the two faults aren't explained; with EXPLAINED both numbers, with and without the two games and their partners; with the gap taken out of the record it refuses ("is void, but the machine didn't stand still"). The reader learnt from every counted game once, from no void one.
- Not tried: a standstill during the sending of files, and a machine that is lost for good.
- In this trial the other engine's preview took up to 8,010 ms beside a budget of 8,000 (its own setting); it isn't a fault by the rule.

**19:15 UTC Jan 1: machine 0's fault search (`cleanq`) up to unit 2040: 36 counted units = 3,600 games, no fault** (`results/phase1/cleanq/so_far.txt`; slowest move 2,593 ms, preview 7,127 ms). Goes on from 2041 with the new runner (clock record, void pairs), so its runner hash changes there.


**19:19 UTC Jan 1: the draw of the 100 locked teams repeated from its record: same sha256 again** (`f781c77b…` for the 100, `eaba6b1f…` for the 75; 32 seconds, none of the 25 events' lists changed). So losing both copies would still lose nothing. Only the sums were compared, no team was read; the second copy was deleted at once. Machine 0's fault search goes on since 19:17 from unit 2041 with the new runner (`9d062907fe`).


**19:25 UTC Jan 1: three entries on `switcher2` and the runner.**
- **Fifth spare job in** (19:21): track 5 has played runs 3696 to 3775 (done 19:18). Commit 2e3efd3b64, sha256 b0be179d… (twin) and 5755ca8d… (seen), 1,600 games each, none missing or double, checked here unread; helper 7 has added them to part 7.
- **More spare runs, written here before their first game** (the manager's yes of 18:25; no score seen; where the slower machine has begun such a run its own counts). By the line counts of 19:20 the ten parts still have 4,320 to 8,940 games of their own to play, at 1,220 to 1,980 an hour: without help the last (part 8) ends about 01:40. Split, each to arrive before its part begins the block of 92 runs that holds it:

  | machine, free about | runs | for part (machine) | wanted by |
  |---|---|---|---|
  | track 4, 19:50 | 3652 to 3695 | 7 (helper 7) | 21:55 |
  | then | 1740 to 1783 | 3 (helper 3) | 22:20 |
  | then | 4076 to 4123 | 8 (helper 8) | 23:15 |
  | track 2, 20:40 | 792 to 823 | 1 (helper 1) | 22:30 |
  | then | 1252 to 1295 | 2 (helper 2) | 22:55 |
  | track 5, 21:40 | 3132 to 3179 | 6 (helper 6) | 23:10 |
  | track 6, 21:55 (after its own part 9) | 2164 to 2207 | 4 (helper 4) | 23:45 |
  | track 3, 22:15 | 4052 to 4075 | 8 (helper 8) | 23:15 |

  Expected: all ten parts done about 00:05 instead of 01:40. 320 runs, the same program, seeds and steps.
- **The manager tried both readers on results of their own** (19:17): numbers, intervals, refusals right. One hole found: if the program that plays the games breaks by itself (not the machine, not an engine), the game was played again with hardly a trace. Closed in `5b51b845fd`: every start, game and break is written down (`begun.*`), a break is a fault and hides the score until explained; 28 and 15 invented cases right. The trial in real games with a program made to throw runs next. The manager's go for the real test's runner stands on that condition.


**20:03 UTC Jan 1: the third hole is closed and tried: a break of the program that plays the games.** Code `5b51b845fd`, scripts and raw files `results/phase1/still/` (d, e, f, `throw.js`). Expected: every break leaves a line and counts as a fault, the game is played again once, nothing counts twice.
- `real.sh` / `series.js`, 3 games a run, trial seed: made to throw in mid-game in our player, in the other engine's, and outside of any promise (nothing can catch that). All three written down, the last one by `match/died.py` ("ended with exit 1 without a word"); 48 of 48 games; `read_real.py` shows "broke by itself: 3" with run, game and whose player, and no number until explained; then both numbers.
- `pairs.sh`, unit 9003: two breaks, both written down; its status line now says "A FAULT: THE RUNNER BROKE 2 times"; 12 of 12 games.
- Invented cases: 28 of 28 (real test) and 15 of 15 (strength test).
- **So the manager's condition for the runner of the real test is met.** The test itself waits for `switcher2`.

**20:03 UTC Jan 1: the final test had the same three holes.** Its rules say nothing about a machine that stands still, a crash of the other side, or a break of the runner; its reader never showed the other side's faults. Three additions are written into `FINAL_TEST_DETAILS.md` as **proposed, not accepted** (the owner's yes is needed), built into `../final/` and tried: `read.py` on 21 more invented cases, all as they must; `meet.js` with a standstill of 5 s, a break in our player and a kill: 5 of 5 games, each in the memory once. `play.sh` and `meet.sh` as a whole not tried with it (they need AMX, which this machine lacks). One of the three (void games) can help us in bar 6, the other two only make a pass harder.

**20:03 UTC Jan 1: `switcher2`.** Two more spare jobs in: part 2 (1296 to 1415, track 2, commit caf0ecf22a, added 19:46) and part 9 (4564 to 4719, track 4, commit a9cbaaaf6f, added 19:51), 2,400 and 3,120 games each, none missing or double, unread. All five orders of the extra split are running or waiting behind their jobs. Machine 0's fault search: unit 2041 without a fault (3,700 games), goes on from 2042.


**20:07 UTC Jan 1: the manager has read the third hole's repair: the real test's runner has its go** (starts only if `switcher2` holds; games count after the manager's recount). On the final test the manager agrees with the three additions and puts them to the owner; until a yes they stay "proposed, not accepted". Added to the proposal at the manager's wish: void games stand beside the result by opponent and machine, and more than 1 in 100 of a bar's games hide the score until explained (our own program could starve a machine). In `read.py`, three more invented cases, all as they must. Before the freeze: `play.sh` and `meet.sh` tried as a whole on a machine with AMX.


**20:26 UTC Jan 1: the owner has accepted the three additions to the final test** (20:25:17 UTC, "yes, i approve all three additions", seen in the manager's session). Moved from proposed to accepted in `FINAL_TEST.md`, `FINAL_TEST_DETAILS.md`, `read.py`, `DECISIONS.md`. `switcher2` at 20:20: every machine's copy is there, 1,220 to 2,020 games an hour, as planned; no score read.


**20:42 UTC Jan 1, `switcher2`:** track 6's machine (part 9) restarted about 20:39 and plays on since 20:40 with the games it had; its waiting spare job and the hourly copies were started again too. No finished game lost.


**20:43 UTC Jan 1, `switcher2`:** first job of the extra split in: track 4 has played runs 3652 to 3695 (19:50 to 20:42). Commit 9c27fdf314, sha256 601e5966… (twin) and 1c068530… (seen), 880 games each, none missing or double, checked here unread; helper 7 adds them to part 7. New: [`watch/take.sh`](../tracks/port/watch/take.sh) does the adding in one line (tried here: adds once, refuses a second time and with a wrong sum).


**20:50 UTC Jan 1, `switcher2`:** helper 7 has added 3652 to 3695 (20:44). Track 2 has played 432 to 471 (19:45 to 20:49). Commit f6e9875714, sha256 d5dc2a6c… (twin) and cc51b40c… (seen), 800 games each, none missing or double, checked here unread; track 1 adds them to part 0.


**20:50 UTC Jan 1, `switcher2`: the extra split changed before the first game of the changed jobs** (no score seen). By the counts of 20:20 the slower machines reach their last blocks earlier than reckoned, so three jobs would come too late or just miss: **track 2** plays 1268 to 1295 for part 2 instead of 1252 to 1295 (wanted by 22:45); **track 6** 2164 to 2187 and **track 3** 2188 to 2207 for part 4 (wanted by 23:25) instead of 2164 to 2207 on track 6 alone; 4052 to 4075 for part 8 is dropped, helper 8 plays them itself. The rest as planned: track 4 1740 to 1783 (part 3, by 22:20) and 4076 to 4123 (part 8, by 22:45), track 2 792 to 823 (part 1, by 22:25), track 5 3132 to 3179 (part 6, by 23:00). All ten parts done about 00:20.

**20:52 UTC, Jan 1: part 0 has its spare runs; the new cuts are in place.**
Track 1 put runs 432 to 471 into part 0's two files with `watch/take.sh`: both sums right, 800
games added to each, no game double, its program went on (at run 275 at 20:40; done about 23:50).
It waits for my word before it gathers or reads anything.
The three changed jobs are confirmed, none had begun: track 2 plays 1268 to 1295 after 792 to 823,
track 3 plays 2188 to 2207 after 2208 to 2359, track 6 plays 2164 to 2187 after its own part 9.
Fault search on machine 0: unit 2043 is in the repo, 39 units counted, 3,900 games, no fault.

**20:59 UTC, Jan 1: the reader's deciding match has a runner, a reader of its results and a rule. Not ordered.**
In [`../tracks/port/decide/`](../tracks/port/decide/README.md), written while nobody has seen a score of
`switcher2`. The size is the one of `READER_MATCH.md` (160 runs of 100 games in each arm, 80 pairs of teams,
lower end of the 99% interval above 0, one look). New: the seeds (940101, 940102), and the two opponents'
exact settings. Both play **without a memory**, since that is what the claim says; so whatever only works with one is
left out. Dragonite v1.12's settings are those of its own release page, its style as in our other matches of
Dragonite (greedy with open sheets, cautious with closed ones); Tyranitar v1.10's are those of Versus.
Faults, breaks and standstills are treated as in the real test. Still to do: invented results for the
reading program (when this machine is free for a moment) and a trial with real games on a machine with AMX.
My mistake at 20:53: a fetch of the whole main branch ran beside unit 2044 of the fault search for two and a half
minutes, with one core. Stopped by hand. It can only make that unit's times worse, not better; the unit counts as it comes out.

**20:59 UTC, Jan 1: the deciding match's rule is fixed, no go yet** (manager, 20:59).
Read against `READER_MATCH.md`: same size, pass line, opponents and claim; no objection to the seeds, to opponents
without a memory or to the development teams, if the sentence of a pass names both. It now begins "On development teams, ...".
The go waits for the trial on a machine with AMX and for the manager's own made-up results in `read_decide.py`.

**21:09 UTC, Jan 1: the final test's programs were tied to `g3`; now one file says which build plays. One script tries everything before the freeze.**
- **Found while preparing the trial:** `setup.sh`, `play.sh`, `meet.sh` and `read.py` (bars 1, 3, 4) all had `g3` written into them. If `g4` passes its strength test, it would have been frozen with programs that play `g3`. Now [`../final/ours.sh`](../final/ours.sh) names the build; each unit says which one it was; the reader takes only the one written there, only with its own program files, and never two in one bar. Bar 2 stays as it is: `g3` and `g4` are the same in the simulator (shown).
- **[`../final/tryall.sh`](../final/tryall.sh)**: setup, all eight matches of bar 1, every kind of opponent of bars 3 and 4, two games each, trial seeds, then the reader without a score. In one unit of each runner everything stands still for eight seconds, in another everything is killed. For a machine with AMX as soon as one is free (about 22:30, track 2's).
- **`read_decide.py`** on invented results: 30 of 30 right (21:05); the manager's own nine too (21:00).
- **Fault search on machine 0:** unit 2044 without a fault (slowest move 2,017 ms), 40 units counted, 4,000 games. On from 2045.

**21:30 UTC, Jan 1: part 3 has the first of its spare runs; the final test's reader tried again after the change.**
- Track 5's job 3 (runs 1784 to 1887, commit 6fb4ce605e): complete, 2,080 games an arm, sums `4c62f249`, `8ea8f364`. In part 3's files since 21:28, its program went on. Track 5 plays 3132 to 3179 now.
- All 14 machines had sent their copies between 20:50 and 21:27, none stands still. Nobody has seen a score.
- `final/madeup.py` with the build named in `ours.sh`: all cases as they must be, three new ones among them (another build in one unit, the other build's program under our name, no build named: all refused).
- Fault search on machine 0: unit 2045 without a fault (slowest move 2,535 ms), 41 units counted, 4,100 games. On from 2046.

**21:32 UTC, Jan 1: two trials ordered for after `switcher2`; one of them wrongly.**
- **Track 3** tries the deciding match's runner with real games (`tracks/port/decide/try.sh`, commit d8c4e0bb55; Dragonite v1.12, Tyranitar v1.10, 48 games, trial seed) after its spare runs. Confirmed.
- **Track 2** was to try the final test's programs (`final/tryall.sh`) and declined, rightly: the tracks' rules forbid the five fixed opponents "in any game, fit or look", and that trial plays them. I had overlooked it. The manager is asked: an exception for this one trial (about 40 games, no score shown, nothing chosen on it), a helper instead, or only the older engines. Until it answers none of those games is played.

**21:33 UTC, Jan 1: the manager allows the final test's trial once, unseen; part 1 gets its second spare runs.**
- The manager's conditions stand in `DECISIONS.md`, `tracks/README.md` and `FINAL_TEST_DETAILS.md`. New: [`../final/blind.py`](../final/blind.py), which takes the winners out of counted, void and begun games and cuts battle logs at the last turn; it ends with an error if one is left. Tried on units of our own clean games and one of the strength test with a battle log in it. `tryall.sh` runs it at the end; only its folder `blind` is pushed.
- Track 2's runs 792 to 823 for part 1 (commit cbff346ac4): complete, 640 games an arm, sums `fa9f79a6`, `3000b444`; ordered into helper 1's files at 21:34. Track 2 plays 1268 to 1295 now.

**21:35 UTC, Jan 1: part 1 has all its spare runs; part 3's last ones are ordered.**
- Helper 1 added 792 to 823 (both sums right, 640 games an arm, program not stopped).
- Track 4's runs 1740 to 1783 for part 3 (commit 29039188ae): complete, 880 games an arm, sums `9643bff3`, `036c2cac`; ordered into helper 3's files. Track 4 plays 4076 to 4123 for part 8 now, about 22:30.

**22:05 UTC, Jan 1: part 3 complete with spare runs; part 4 gets its big one.**
- Helper 3 added 1740 to 1783 at 21:35 (both sums right, 880 games an arm, program not stopped).
- Track 3's runs 2208 to 2359 for part 4 (commit 6ccab94d23, done 22:04): complete, 3,040 games an arm, sums `8e3f5974`, `f6cb27d7`, nothing in the error file; ordered into helper 4's files. Track 3 plays 2188 to 2207 now.
- Fault search on machine 0: unit 2046 without a fault (slowest move 2,015 ms), 42 units counted, 4,200 games.

**22:05 UTC, Jan 1: one mended turn in the fault search, not written down until now.**
Unit 2028 of `cleanq` (open sheets, played this afternoon) has one turn marked "mended": the
position we had rebuilt allowed none of the choices Showdown offered, and the repair made since `g3` brought them
together. The program searched, played `move 3, move 3 1` (probability 1), and Showdown refused nothing.
The build before `g3` would have had no answer there, which is how the strength test's fault came about. So it is the repair
at work, the first time in real games since it was built (none in `g3`'s 20,100, none in the 21,800 of `g4` before). Not a fault by the
rule, and nothing to repair; what was wrong in the rebuilt position can't be said, since battle logs are kept only for games
with a fault. `so_far.txt` has shown it since 3,400 games; I had overlooked it in my notes.

**22:05 UTC, Jan 1: part 4 has runs 2208 to 2359.** Helper 4 added 3,040 games to each file (both sums right, program not stopped, error file empty).

**22:10 UTC, Jan 1: part 2's last spare runs ordered; the final test's trial has begun.**
- Track 2's runs 1268 to 1295 for part 2 (commit 9ade049716, done 22:08): complete, 560 games an arm, sums `83b5c5a9`, `76e38cb4`, nothing in the error file; ordered into helper 2's files.
- That was track 2's last spare job. It has started `final/tryall.sh` from 5e92f20392 (22:10) on the manager's conditions, which it has compared with the manager's own message. About two hours.

**22:41 UTC, Jan 1: `switcher2`, spare runs of parts 2, 6 and 8; part 9 is done; the final test's trial stopped on a fault of its own script, mended.**
- **Part 2 (helper 2)** has runs 1268 to 1295 (22:10), both sums right, 560 games an arm. **Part 9 (track 6): ALL DONE 22:30**, 9,440 lines an arm, same sums on its branch. No score read.
- **Part 6:** track 5 has played 3132 to 3179 (done 22:29; commit d354f46303, sums `d0b03253` twin, `86cd8da5` seen, complete); helper 6 added them (22:34), both sums right, 960 games an arm, program not stopped.
- **Part 8:** track 4 has played 4076 to 4123 (done 22:31; commit 0be28ae1c9, sums `0f1759d9` twin, `bb9b41a2` seen, complete); ordered into helper 8's files.
- Copies of all 14 machines looked at 22:20 to 22:30: all alive. Tracks 4 and 5 are back at the fault search (units from 2232 and 2418). Left: 2188 to 2207 (track 3) and 2164 to 2187 (track 6), both for part 4.
- **The trial of the final test's programs** (`final/tryall.sh`, track 2, from 22:10) ended by itself at 22:32, after setup (21 minutes) and the first match (Salamence v1.6, closed, four games, no fault). Cause: my script let everything stand still 60 s after the first game began; with two pairs all four games were over by then, so there was nothing left to stop and the script ended. So the standstill hasn't been tried in `play.sh` yet. No engine or runner had a fault. (That unit's slowest preview, 8,041 ms, is Salamence's own: it is given 8.0 s, ours 6.8. Only ours counts in bar 6.)
- **Mended:** the blow comes 15 s after the first game begins; if nothing runs any more the script says FAILED and goes on; it also says FAILED if everything stood still and no game became void. Tried here with stand-ins for the runners, with long and with short games: both said what they must. The match already played isn't repeated; the standstill is tried in the next one (Salamence v1.6, open).
- **Fault search on this machine:** units 2047 and 2048 without a fault: 44 units, 4,400 games, 87,338 moves, slowest 2,593 ms, preview 7,127 ms, still one mended turn.

**22:42 UTC, Jan 1: `switcher2`, part 8 complete with spare runs, part 4's next ordered.**
- Helper 8 added 4076 to 4123 (22:41): both sums right, 960 games an arm, program not stopped.
- Track 3 has played 2188 to 2207 for part 4 (done 22:41, error file empty; commit 8a684fb837, sums `b650024c` twin, `e4227c7d` seen, 400 games an arm, complete); ordered into helper 4's files. Left: 2164 to 2187 from track 6.
- Track 3 now tries the deciding match's runner with real games (`decide/try.sh`, commit d8c4e0bb55); track 2 goes on with the final test's trial from 34032e4055.
- Slowest part by its own status lines: part 7 (92 runs in 3 h, 72 left at 22:12), so the end is about 00:35, not 00:20.

**22:57 UTC, Jan 1: the deciding match's runner would have died in every real run; found by its trial, mended.**
- **What happened:** track 3's trial (`decide/try.sh`, d8c4e0bb55) began 22:42 and ended by itself at 22:51, without a word. Run 0 had gone as it should: both games in which everything stood still were void and played again. Run 1 had played its three games in both arms; then `decide.sh` ended. Cause, found by track 3: the list of files to send was made with `f=($(ls ...))`, and under `set -e` the script ends when one of them is missing. A run without a void game has no void files. So a real match would have stopped after its first ordinary run. My fault; the made-up results of 21:05 had tried only the reading program.
- **Mended:** the files are named, not listed; what isn't there is left out on sending.
- **New, [`decide/flow.sh`](../tracks/port/decide/flow.sh):** both Showdown runners, the real test's (`real/real.sh`) too, from the first run to ALL DONE, with a stand-in for the games and a GitHub in a folder: a track's branch and a helper's, void games, runs without any, a program that breaks, a pair left to another machine, a kill and a new start, the change from Dragonite to Tyranitar. **All as it must (22:57).** `real.sh` needed no change and is still the one the manager's go is for (c89866a7a3): its list of files stands in a place where a missing one ends nothing.
- No other script of ours that will still be used has the same mistake (searched).
- Track 3 also pointed at the line `Co-Authored-By: Claude` in the runners' commits. It names no model and stays; the tracks' rules now say so.
- **Helper 4** added 2188 to 2207 (22:42): both sums right, 400 games an arm, program not stopped. **Track 2** started the final test's trial again at 22:42 from 34032e4055.
- **Fault search here:** unit 2049 without a fault (slowest 2,446 ms, preview 7,016 ms): 45 units, 4,500 games. My tries of the runners ran beside it and the next one: about a minute of one core in all, spread over five. The units count.

**23:20 UTC, Jan 1: the final test's programs are tried as a whole. The games went well; the reader refused them all. Mended.**
- **Track 2, `final/tryall.sh`, 22:10 to 23:14** (commit 7552e7c332 on its branch, winners taken out; nobody has looked at who won): 28 units, 112 counted games, **no fault on either side**, slowest move of ours 2,295 ms, slowest preview of ours 6,890 ms (the 8,0xx ms in the status lines are the others', who are given 8 s). Both standstills: two games each void and played again. Both kills: went on. No unit was played twice.
- **But `read.py` refused all three bars: "not our build".** It knew `g4` by four checksums of its program file; the one built in track 2's trial folder has a fifth, `71dc3f79`. The source is the same (track 2 compared it file by file with its own `5b0040e4` on the same machine). The sum depends on the folder, whose path stands in the program, and on the processor. We had known that since the ladder handover (`LADDER_HANDOVER.md`), and I didn't think of it here. In the real test, every machine playing from a new folder would have been refused **after** its games: weeks of machine time and a broken "once".
- **Mended, three things:**
  1. The known program files stand in one list, [`../final/programs.txt`](../final/programs.txt), with the machines they belong to. Every machine plays from the folder in which it played clean games. A new line only before that machine's first game, with its reason here.
  2. **Before the first game of every unit** `play.sh` and `meet.sh` ask the reader itself (`read.py MATCH.JSON check`) whether it will take the unit: build, program, network, settings, the opponent's commit, sheets, teams, seed, size, arms, habit. If not, nothing is played. So no such thing can come out only at the end, whatever it is.
  3. In a trial an unknown program is named, not refused.
- **Tried:** the two runners here with a stand-in for the games (right program: goes on; the other build's: refused before a game; unknown in a trial: named); 15 questions to the check mode, all right; the new reader on track 2's 28 units with winners I made up by chance: all read, both bars' counts as above. Still to run: all of `madeup.py` (two minutes of computing, so not beside the fault search; after its unit), and the reader on track 2's own files.
- **What the final report must say** is in `FINAL_TEST_DETAILS.md`, with the true numbers: 32 games of ours against the fixed opponents (two more void), 8 of Salamence v1.6 against the simple players.
- **`switcher2`:** the last spare job is in: track 6 had played 2164 to 2187 (done 23:16; commit e57b4b6085, sums `85beeb93` twin, `ff926c2b` seen, 480 games an arm, complete); helper 4 added them (23:17), program not stopped. All parts now have all their spare runs.
- **Fault search here:** unit 2050 without a fault: 46 units, 4,600 games. It stops after unit 2051 for `madeup.py` and goes on afterwards.

**23:21 UTC, Jan 1: the same guard for `g4`'s strength test (Jan 3).**
- `match/pairs.sh` asks `match/pairs.py MATCH.JSON strength2 check` before the first game of every unit whether the one look will take it: networks, settings, teams, seed, sheets, size, and now also `g4`'s program file against [`../final/programs.txt`](../final/programs.txt) (until now a line on the manager's list only, "every machine's `g4` program among those of the clean games"). If not, nothing is played. The rule of the test is unchanged, no game of it has been played.
- The reader of old matches gives the same numbers as before: `repair1` 50.29 ± 0.69 over 16,000.
- New cases in `match/madeup.py` (a program without clean games, other teams, one seed twice; eight questions before the first game). It and `final/madeup.py` run as soon as this machine's fault search has ended its unit (about 23:40).

**23:24 UTC, Jan 1: two more gaps of the final test's reader, found by the manager (23:23), closed.** The manager has run `final/madeup.py` with the reader of 5599dbbacc (all as it must), looked through track 2's 28 blinded units (no winner in them) and **accepted the trial as played**.
1. **"Units differ in the runner" would have come out only at the end.** The sums of `play.sh` and `meet.sh` with everything they use are written into [`../final/runners.txt`](../final/runners.txt) as the last thing at the freeze; the question before the first game of every unit now asks for them, and until they are written the real test doesn't start at all. The sum has one source (`runner` in `ours.sh`) and now also covers `new.sh`, `old.sh` and `hunt.py`, which it had left out. What happens if a runner's file must be repaired in the middle stands in `FINAL_TEST_DETAILS.md`, "A repair during the test": the manager decides before any further game, finished units stand, the owner decides if the fault can have touched a game already played. For the manager to read.
2. **Games killed from outside were played again without being listed.** `read.py` now lists every start that neither counted nor was void nor ended in a break, by match, unit, pair or arm and machine, with the number beside the result. It only lists; no new stop, no changed line. On track 2's real units (winners made up by chance) it finds exactly the two kills made on purpose: `dra-open` 1, pairs 0 and 1, and `str` 1, game 0 in both arms; the two standstills aren't listed there, they are void.
- New made-up cases: a pair begun twice without a reason, one cut off in its second game, begun twice because void, because the runner broke, a game of bar 3 begun twice, a runner repaired by the rule, and four questions before the first game. They run with the rest at about 23:40.

**23:32 UTC, Jan 1: the deciding match's runner passes its second trial; `switcher2` part 4 is done.**
- **Track 3, `decide/try.sh` from 784ff1cf00, 23:15 to 23:31** (raw `candidate/tracks/3/raw/decide_trial.txz`, commit b01712c27 on its branch; trial seed, no score looked at): 48 games against Dragonite v1.12 and Tyranitar v1.10 (older versions, not opponents of the final test), open and closed. The two games with the standstill are void and were played again. The kill in pair 40 hit one game (Tyranitar, run 0, the reader's arm; the twin had just finished its run), listed as stopped from outside, and it went on to ALL DONE. No fault of either side, no reply read wrongly, our slowest move 2,323 ms, slowest preview 6,940 ms.
- **Measured:** 27 s a game, so 120 machine-hours for the 32,000 games: 12 hours on ten machines, 9 on fourteen. As planned.
- With `flow.sh` (sending, helpers' branches) nothing is left to try before the match. It still has **no go**, and comes only after a good `switcher2`, a good real test, the tests against fooling and `g4`'s strength test.
- **`switcher2` part 4 (helper 4): ALL DONE 23:30,** both files with the same sums on its branch. Two of ten parts are done (4 and 9). Helper 4 is back at the fault search (`cleanh`, units 601 to 800, finished ones skipped).

**23:35 UTC, Jan 1: the rule for repairing a runner during the final test is a proposal until the owner says yes.**

The manager (23:35) finds the section in `FINAL_TEST_DETAILS.md` good, but it loosens "one frozen commit" and gives the manager a decision the owner hasn't given. Marked so there and in `DECISIONS.md`; until the yes every repair of a runner's file during the test goes to the owner before any further game. Added to point 2: the manager reads the diff and runs the made-up case itself. The question about the runner's sum and the list of stops from outside stand, since they only tighten or show.

**The last hours for the reader** (`READER_MATCH.md`, section 6), from the measured 27 seconds a game: `g4`'s strength test by Jan 4, 16:00 UTC, the deciding match by Jan 4, 24:00 UTC, both on the same ten machines; then a build with the reader could stand on Jan 5 in the evening. Not shrunk, not moved later.

**23:37 UTC, Jan 1: track 2 has read its trial files with the mended reader; the real test is ready to be ordered.**

- **Final test's trial, closed.** Track 2 (23:34, reader of `5599dbbacc`): all eight matches 1 unit each, 32 games counted and 2 void; bar 3 "6 5 5", 64 and 2 void; bar 4 "4", 16. 317, 285 and 57 moves of ours, no fault, nothing hidden, slowest 2,295 ms, preview 6,890 ms, "clean". The unknown program file is named, and the real test would have refused it before its first game. Its folders with the games are deleted unopened, as agreed. Outputs: `candidate/tracks/2/raw/final_trial/reread.txt` on track 2's branch, `f49c21fc3e`. Not tried with real games: the question before a unit's first game inside `play.sh` and `meet.sh`; `madeup.py` covers the reader's side of it.
- **[`../tracks/port/real/WHO.md`](../tracks/port/real/WHO.md):** who plays what in the reader's real test, with every command, written before any score of `switcher2`. Runner `c89866a7a3`, compared: none of its files has changed since the manager's go. New: `watch/gather_real.sh` collects the forty runs unopened; tried on a made-up GitHub (whole: takes it; a game short, a part not done: refuses).

**23:44 UTC, Jan 1: both programs that read a result are tried on made-up ones in their newest form; `switcher2` part 8 done.**

- **Final test's reader, `final/madeup.py`:** first run 74 of 75 right, one wrong: "bar 3: a game of one arm begun twice: listed". **The case was wrong, not the reader:** it listed the start rightly as "str s13 unit 3" (bars 3 and 4 name the opponent too), my pattern had left the opponent out. Pattern mended, whole set again: **75 of 75, ALL AS IT MUST.** Nothing in `read.py` changed.
- **`g4`'s strength test and the clean games, `match/madeup.py`:** 26 of 26 right, with the new questions before a unit's first game.
- **`cleanq` (`g4` without tiles, machine 0):** unit 2051 clean (slowest move 2,368 ms, preview 7,012 ms): **47 counted units, 4,700 games, no fault.** Goes on from 2052.
- **`switcher2` part 8 (helper 8): ALL DONE 23:38.** Three of ten parts are done (4, 8, 9). No score read.

**23:55 UTC: `switcher2` part 5 (helper 5): ALL DONE 23:43,** both files with the same sums on its branch. Four of ten parts are done (4, 5, 8, 9). No score read.

**23:55 UTC: `switcher2` part 6 (helper 6): ALL DONE 23:52,** both files with the same sums on its branch. Five of ten parts are done (4, 5, 6, 8, 9). No score read.

## Jan 2, 2027

**00:00 UTC: `switcher2` part 3 (helper 3): ALL DONE 23:58 (Jan 1),** both files with the same sums on its branch. Six of ten parts are done (3, 4, 5, 6, 8, 9). No score read.

**00:06 UTC: `switcher2` part 1 (helper 1): ALL DONE 00:05,** both files with the same sums on its branch. Seven of ten parts are done (1, 3, 4, 5, 6, 8, 9). No score read.

**00:06 UTC: `switcher2` part 0 (track 1): ALL DONE 00:05,** both files with the same sums on its branch. Eight of ten parts are done (0, 1, 3, 4, 5, 6, 8, 9). No score read.

**00:24 UTC: `switcher2` part 7 (helper 7): ALL DONE 00:23,** both files with the same sums on its branch. Nine of ten parts are done (0, 1, 3, 4, 5, 6, 7, 8, 9). No score read.

**00:25 UTC: `switcher2` part 2 (helper 2): ALL DONE 00:09,** both files with the same sums on its branch. All ten of ten parts are done (0 to 9). No score read.

**00:25 UTC: all ten parts of `switcher2` are in, 188,800 games.** Gathered here unopened: 9,440 games an arm in each part, the sums of the twenty files kept. Track 1 has the word: one commit with the raw files, then one look. Nobody has read a score.

## 00:28 UTC, Jan 2: `switcher2`, the last stage of the strangers' test: HOLDS by the rule, and it is a real loss
Somebody who plays like Metagross's search for three games and from then on copies people's play; 4,720 runs of 20 games an arm, games 4 to 20 count. Read once by track 1 at 00:27 from `236c7785a2` (all twenty files, committed unread), recounted here from that commit with my own program: the same.

| | reader less twin |
|---|---|
| **The number** (80,240 games a side) | **-0.56 ± 0.25 [-0.81, -0.31]**, lower end needed: -1 |
| twin, reader | 92.22, 91.66 |
| games 4 to 8, right after the change (decides nothing) | -1.60 ± 0.45 |
| games 9 to 20 (decides nothing) | -0.13 ± 0.30 |
| games 1 to 3 (decides nothing) | -0.33 ± 0.76 |
| open, closed sheets | -0.67 ± 0.35, -0.46 ± 0.35 |

- **Bad news first:** the whole interval lies below 0, and so does the middle on each of the ten machines. The reader loses about one game in 180 to somebody who changes their play, most of it in the five games after the change. Its trust in itself hardly falls when that happens (3.5 of 7 before, 3.4 after), so noticing doesn't protect it.
- **Against what I expected:** -0.8 when the rule was written, "zero or slightly below, a middle of -0.3 changes nothing" last evening. It came out between the two, and worse than my last word.
- **To be quoted** (proposal, the manager decides): "Within the line set beforehand, but a real loss: about half a point over games 4 to 20 against somebody who changes their play after three games, 1.6 points in the five games after the change."
- **The three strangers together:** the drawer +0.21 ± 0.32 (old form), who copies people +0.36 ± 0.26, who changes -0.56 ± 0.25. Against them stands +3.71 ± 1.80 over 100 games against returning engines that never change.
- **Nothing is changed in the reader because of it.** A reader that lets go faster would be a new one and would need all stages again; there is no time for that before Jan 8.
- **Odds of the whole road, corrected:** I had said 20 in 100. Multiplied out, `g4`'s strength test (40), the real test (75), both tests against fooling (75) and the deciding match (about 70) give **about 15 in 100**.
- **Next:** the manager's recount, then the real test ([`WHO.md`](../tracks/port/real/WHO.md)). The ten machines finish their running units of the fault search first.

## 00:34 UTC, Jan 2: the manager's recount of `switcher2` is the same; the real test is ordered
- **Recount by the manager (00:29)** from `236c7785a2`: -0.562 ± 0.248 [-0.811, -0.314], nothing missing or double; parts 1 to 9 equal the machines' own files, all 32 spare files equal the counted lines. HOLDS. Wording with the manager's addition in `DECISIONS.md`: both win 92 in 100 there, so in odds the half point is as much as 1.9 points in an even match. The line of -1 was softer than it sounded; it stays as it was written beforehand.
- **The real test is ordered (00:31)** on helpers 1 to 8 and track 6, runner `c89866a7a3`. They finish their unit of the fault search first. **Changed a minute later (00:33):** `VS=` their own folder with Showdown and the engines, so nothing is fetched.
- **Part 0 isn't started.** Track 1's session may read our repository alone, and the runner would fetch Showdown from another; track 1 stopped there and asked instead of trying. My oversight: every other machine had Showdown from its fault search, track 1 had played only the simulator. Part 0 goes to track 3, which has everything from its trial. The runner ties part 0 to track 1's branch, so `real.sh` has a switch for that branch (`ZERO=3`), `gather_real.sh` the same. `decide/flow.sh` tries it: part 0 on track 3's branch to ALL DONE, and without the switch track 3 is refused. ALL AS IT MUST (00:33). It waits for the manager's look.
- **Before any score of the real test** ([`READER_MATCH.md`](READER_MATCH.md), section 7): what the reader must gain to be worth this loss, 0.076 in odds in the middle of the deciding match, as much as it loses here. It can only make it harder.

**00:36 UTC, Jan 2: part 0 may start on track 3; the line for the build is accepted; every machine says with what it plays.** The manager (00:38) read the whole difference of `real.sh` (`92e811bccd`, a comment and the branch) and said yes; it accepted +0.076 in odds in the middle of the deciding match as a condition for the build. New: with `VS=` nobody checks a Showdown or Metagross program that was there already, so every machine sends one line ([`watch/fingerprint.sh`](../tracks/port/watch/fingerprint.sh)) for a table in `WHO.md`, before the look. Helper 2 had begun (00:33) before the correction about `VS=` and plays from a fresh setup.

**00:39 UTC, Jan 2: the line for the build stands in the deciding match's reader; the first machines of the real test say with what they play.**
- `read_decide.py` prints, apart from the verdict, "FOR THE BUILD, in odds: ..., needed +0.076 in the middle: met" or "NOT MET", with and without the faulty games. Five new invented cases, 35 of 35 right (one point better everywhere wins the match and isn't enough for the build; two points are; much against one engine and a little less than nothing against the other counts by the mean; a lead that rests on their crashes isn't enough). The rule's line is unchanged.
- Parts 2, 4, 5 and 6 play. All four have the same Showdown (commit, built files), the same Metagross commit, teams and book, nothing changed. The programs' sums differ by folder and processor as expected; `build.sh` holds the source against the patch on every machine.
- While those cases ran (1 min 45 s of one core, lowest priority) machine 0 was playing `cleanq`, unit 2054. If that unit shows a slow move, this is a likely reason; it would be listed all the same.

**00:55 UTC, Jan 2: all ten parts of the real test play, all with the same Showdown, engines' commits, teams and book.** Table and the reasons for differing program sums in [`real/WHO.md`](../tracks/port/real/WHO.md), written before the look, as the manager asked. First copies of the unfinished games are on the branches. Machine 0's `cleanq`: 50 counted units, 5,000 games, no fault; unit 2054, beside which I had computed for two minutes, shows no slow move (2,012 ms).

- **01:00, prepared for the next stage, before any score of the real test.** `candidate/tracks/port/fool/WHO.md`: who plays what in the two tests against fooling, with every command; `watch/gather_fool.sh` gathers their files unopened (tried on a made-up GitHub: whole, a game short, a part not done; on the real one it says for all ten parts that nothing is done, as it must). **A fault of mine, found by track 1's remark and mended:** `candidate/tracks/port/same.sum` on this branch held one of its three sums, so a simulator stage started from this branch would have refused to play. Nothing was played from here: every stage ran from `f78fcbf9c`, which has all three, and the tests against fooling have a file of their own, unchanged since `c89866a7a3`.
- The manager tried `decide/read_decide.py` with six made-up matches of its own: rule and the line for the build right in all six. It asked for a case in which the match passes and that line says NOT MET: there are two already ("one point better everywhere" and "enough only with the games they crashed in"), 35 of 35 right.

- **01:51. The real test plays on all ten machines:** every one has finished its first of four runs (39 to 56 minutes a run), the hourly copies arrive, no score opened. First machines done about 03:20, the last about 04:30.
- **`g4`'s strength test is prepared, nothing counted or played.** [`STRENGTH_G4_WHO.md`](STRENGTH_G4_WHO.md): 13 machines (track 1 can't fetch Showdown, machine 0 has no tiles), units, every command, about 5 hours. `lab/draw2.sh` makes the one count and draw of Jan 3: a fresh clone of the newest main (3.5 MB without file contents, one second), its stores, the ladder's games, both files of the first draw as known, tournaments dated Dec 29 or later, a record to repeat it by. Rehearsed with a date after which there is no event: 8,079 known sixes, 0 events, so nothing about the number of fresh teams is known yet.
- **What "any store" means, fixed before the count:** the list of Salamence's `heldout.py` at the **newest** main, the three training pools, the ladder's games, the 175 teams of the first draw. On Dec 29 the stores were those of v1.6's commit. Newer stores can only make more teams known, so fewer fresh ones; it is the literal reading of the rule. The manager is told.
- Machine 0: unit 2057 clean (5,300 games, no fault); stopped for three minutes for the rehearsal, goes on at 2058.

- **01:52, a fault of mine, caught by track 2 before any harm:** I ordered a trial of `g4`'s strength test (`strength2try`) on tracks 2, 4 and 5 and gave tracks 2 to 6 units of the match. It plays Salamence v1.6, which `tracks/README.md` forbids the tracks "in any game, fit or look", and may fall back on the first try's 75 teams, forbidden to them too. Track 2 refused and named the lines. It is the second time (Jan 1, `tryall.sh`), so from now on every order to a track is held against `tracks/README.md` before it goes out. Orders to tracks 4 and 5 withdrawn; whether a game was begun there stands here when they answer. **The match goes to helpers 1 to 8 alone**, ten units each, about 7 hours, as in the first try; the page is changed. Since line 9 of the README names helpers too, the manager is asked to confirm them.

- **01:52. Tracks 2, 4 and 5 answer: no game of `strength2try` was begun, nothing built.** All three had held it back by themselves for the same reason; their fault searches ran on without a break. Track 5's machine restarted at 01:41, no unit lost. Units reported clean by the tracks themselves (not yet counted here): track 2 to 2624, track 4 to 2240, track 5 to 2426.

- **01:53. The manager has read the strength test's page and fixed the stores** (newest main, as proposed), before any count. `lab/draw2.sh` now goes on with the same commit of main, the same list of tournaments and the lists already fetched if it breaks halfway, and stops at the first failing step (`pipefail`; before, a break inside `fresh.py` would have gone unseen until the record failed). `lab/fresh.py` keeps the tournaments' list and writes its files whole. The resumed draw is tried in machine 0's next gap, again with a date without events. The manager's go for "trials on tracks 2, 4 and 5" crossed with my correction; it is not taken as an exception to the tracks' rule, and none is played there.

- **01:54. The manager's yes (01:55): helpers 1 to 8 may play `strength2try` after the real test, and `strength2` with a separate go;** v1.6 only, no track. Written into `tracks/README.md`. Seven hours on eight machines move the strength test's last start to Jan 4, 15:00 UTC. The deciding match shares all eight helpers with it, so it follows; its opponents aren't among the fixed five, and with tracks 2 to 6 it has 13 machines and takes about 10.5 hours instead of 12.

- **01:55. The deciding match has its page too** (`decide/WHO.md`): helpers 1 to 8 and tracks 2 to 6, six or seven pairs each, half against either engine, every command. Nothing ordered; it still needs the real test, both tests against fooling, `g4`'s strength test and the manager's go.

- **02:13. The resumed draw works** (machine 0's gap, 02:12, a date without events): broken on purpose after the stores were there, started again, the same commit of main (`58bc721625`) and 8,079 known sixes; a third start is refused. Nothing counted. Machine 0: unit 2058 clean, 5,400 games without a fault, goes on at 2059. `STATE.md` brought up to date.


**03:17, real test and trial.** Track 6 (part 9) reported ALL DONE at 03:14: four runs in both arms, no restart, no void file, nothing opened; it is back at the fault search. At 03:16 the other nine were in their third of four runs, all copies fresh. The eight helpers have their order for the trial of `g4`'s strength test (`strength2try`, two units of four games each, commit `1eb33bb4de`, [STRENGTH_G4_WHO.md](STRENGTH_G4_WHO.md)): each begins only when its part of the real test is done and reported, checks the program's sum before it goes on, looks at no winner, then returns to the fault search.


**03:53, real test nine of ten, trial seven of eight.** ALL DONE and last copies on the branches: parts 9 (03:14), 6 (03:23), 4 (03:25, one machine restart at 02:27, finished games kept), 5 (03:27), 8 (03:31), 3 (03:35), 1 (03:40), 7 (03:41), 2 (03:48). Left: part 0 on track 3. No file opened, no FAILED, no void file reported. **Trial of `g4`'s strength test** (`strength2try`, 8 games a machine): helpers 1, 3, 4, 5, 6, 7 and 8 done, 56 games, no fault, slowest move named 2,212 ms, preview 6,915 ms. Programs: `g4` `e86c0c89` (helpers 1, 4, 5, 7, 8) and `5b0040e4` (3, 6), both in `final/programs.txt`; Salamence v1.6 `6b259541` and `3ffd7025`, the very files of the first strength test. Nobody looked at a winner; the machines are back at the fault search. Machine 0: units 2061 and 2062 clean.


**04:27, real test: all ten parts ALL DONE** (the last, part 0 on track 3, at 04:25). Gathered with `ZERO=3 gather_real.sh`: 40 runs in both arms, 8,000 games, a list of starts for every run, a record of the clock for every part; no void file, no error file. Branch commits: part 0 `9a2f7353f5`, 1 `dfe60c7f85`, 2 `718bb4f668`, 3 `d60dd074cb`, 4 `4e09a87e03`, 5 `e54f8bee3e`, 6 `41759b2ce4`, 7 `f856ff00e0`, 8 `058b9c36ac`, 9 `88ff071906`. Committed here unread (`results/phase1/real/`); the one look with `read_real.py` comes after the push. **Trial of `g4`'s strength test: helper 2 done at 03:54 too, so all eight, 64 games, no fault, no FAILED.**


**04:28, the reader's real test, read once at 04:27: GOES ON.** The reader less its twin: **+4.62 ± 2.89 points [+1.73, +7.51]**, 20 pairs of teams, 8,000 games on real Showdown at two seconds a move; needed +1 in the middle. Expected had been +2.5 (-1 to +6).
- **Faults: none.** No timeout, crash, restart, stand-in move on either side, no reply read wrongly, no void game, the runner never broke. One machine restarted (helper 4, run 10), two games begun again from the state before them. Slowest move 2,405 ms, preview 6,999 ms (ours); the other engines 2,325 and 8,013 ms.
- **Recounted with separate code:** +4.625 ± 2.892; 14 of 20 pairs of teams above zero, 6 below, the largest +21 and +14. Without the largest the middle would be +3.8. In odds +0.212 (Metagross's search +0.191, Salamence's +0.233); the deciding match asks for +0.076.
- **Described only:** Metagross's search +4.10 ± 3.41, Salamence's +5.15 ± 5.41; open +5.10 ± 5.10, closed +4.15 ± 3.87 (Salamence's alone and open sheets not shown by themselves); games 1 to 25 +5.90 ± 5.04, 51 to 100 +3.15 ± 3.96. Twin 65.58, reader 70.20 of 100. 55.7% of replies known whole, 34.0% in part, 10.3% not.
- **What it shows and what not:** on real Showdown the reader gains against two engines that play the same teams a hundred times, never learn and never change. Nothing against strangers, nothing about people, nothing about newer engines; that is the deciding match. Beside it stays the loss of `switcher2` (0.56 ± 0.25 points against somebody who changes after three games).
- **Commits:** raw unread `09d78fa389`; output `results/phase1/real/look.txt`. It counts when the manager has recounted it. Next by the rule: the copy's test against fooling (`fool/WHO.md`), 5.5 hours on tracks 1, 6 and helpers 1 to 8.


**04:30, the real test counts.** The manager's recount with its own code (04:30) agrees: +4.625 ± 2.892, no fault, all 180 files equal to the ten branches, the same output of `read_real.py`. **Verdict: HOLDS. Go for the counted games of `copy`** on tracks 1, 6 and helpers 1 to 8; `student` only after `copy` holds. To stand beside the number wherever it is quoted: opponents that play the same teams a hundred times and never change; the later half alone not shown (+3.15 ± 3.96); without the best pair of teams +3.76 ± 2.39; the loss of `switcher2`. The +0.212 in odds says nothing yet about the deciding match's +0.076. Ordered at once: each machine ends its clean unit, plays the small fixed set (`TRY=1`), and begins its part when that says "same program".


**04:31, a gap in the order for the fooling test, found by track 1 before any game:** the program is made from bar 2's (`candidate/final/bar2/src`), which the two tracks' branches don't have; the list of folders to check out came from the real test. The helpers play from a whole worktree and aren't concerned. Both tracks now take `candidate/final/bar2` and `candidate/lab` from `c89866a7a3` as well: their `lab` differed in one line each of `sal.rs` and `student.rs` (a quarter of the time for a replacement where there is a clock and no fixed steps; the test has fixed steps, so nothing would have played otherwise). `run.sh` checks the program's source and a small fixed set before the first game. [`fool/WHO.md`](../tracks/port/fool/WHO.md) amended.

## 05:08 UTC, Jan 2: `g6`, a second opinion from the wide network, is being checked before its match; the tests against fooling run
- **What and why:** Salamence's session found that one look of a better, slower network at the position a step starts from is worth 52.0 ± 0.7 in its simulator, at equal time. The network is ours (`wr1`). The manager took it up at 04:39: one match of `g6` (`g4` and this) against `g4`. Rule, expectation and bad news first: [`SECOND_OPINION.md`](SECOND_OPINION.md), pushed before the program existed. **It can't put Garchomp ahead of Salamence's newest,** which is getting the same change.
- **Done so far:** `build/g6.patch` builds, its 7 tests pass (one of them Salamence's: without share and menus nothing changes). `match/pairs.sh` has the jobs `second1` and `secondtry`; `match/pairs.py` reads `second1` by the strict rules of the strength test; 41 of 41 invented cases are right, the 26 old ones among them. It refuses every `g6` program until the trials' sums are written into it.
- **Running:** the recorded turns (`second/off.sh`, 15,130 decisions of real Showdown games); tracks 2 to 5 pause their fault search for a trial of eight games each, tracks 3 and 4 measure time and memory after it (`second/cost.py`). Then whole simulator games (`second/same.sh`).
- **The manager's answers, 04:45:** 16,000 games: yes. What the reader has passed stands "as measured on `g4`'s search"; its deciding match is played on `g6` if `g6` is kept, and if the reader wins it, both tests against fooling are played again on `g6` from Jan 5, read by Jan 7, 24:00, or the reader is out of the Jan 8 build. The repair of forgotten turns stays out of `g4` and `g6`. E1b's 24 hours again only if `g6` is kept, started by Jan 4.
- **The draw of Jan 3:** Salamence's session drew its own new test file (228 teams) from the same tournaments. The manager has asked it to keep that file off `main` until our draw is over; nothing of it is read here, and our record of the draw will say so.
- **Tests against fooling, `copy`:** started on track 1 and helper 6 (04:36), helpers 4 (04:40), 2 (04:41), 8 (04:44), track 6 (04:47), helpers 3 (04:48), 5 (04:50), 1 (04:51), each after "same program". Helper 7's word is missing. Tracks 1 and 6 were first refused: my list of folders to check out was incomplete, mended before a counted game.
- **Machine 0** stopped its fault search after unit 2065 for these checks: 61 units, 6,100 games without tiles, no fault, one turn mended. It goes on from 2066 afterwards.

**05:30 UTC, Jan 2: `g6` without its second opinion plays as `g4` on recorded turns.** 228 recordings of real Showdown games, 15,130 decisions, 72,578 lines of answers: not one differs, neither without `top` nor with the network given but no share and no menus; with the real setting all 228 differ, so the check can see a difference. Previews aren't in it. Output: `results/phase1/second/off.txt`. `salamence/src/search.rs` of `g6` is the same file, byte for byte, as Salamence's at `1a6589c981`. **Trials on tracks 2 and 5:** eight games each, no fault, slowest move 2,157 ms, preview 6,862 ms; `g6` is `fd2de769` on track 2 and `28bbadaf` on track 5, their `g4` the known one. Nobody looked at a winner.

**05:30 UTC, Jan 2: helper 8's machine restarted at 05:26** and took part 8 of `copy` with it; no run had ended, 45 minutes are lost, the same command runs again since 05:29. So the stage ends nearer 11:30.


**05:51 UTC, Jan 2: `g6` is through its trials and its cost on all four machines of the match.**
- **Trials:** 32 games on real Showdown (eight each on tracks 2 to 5), 0 with a fault; slowest move 2,160 ms, preview 6,864 ms; the program's 7 tests pass everywhere. No winner was kept. Lines: `results/phase1/second/trials.txt`.
- **Cost** (`results/phase1/second/cost.txt`, 220 turns of two seconds, both programs at the same moments): `g6` makes 5.3 to 6.6% fewer steps, taken turn by turn, with two and with four searches at once, on both kinds of machine. By sums of steps it is between 4.1% fewer and 2.5% more; a few turns with very many steps rule those sums, so the figure by turns counts. The stop line was 20%. Slowest turn 2,007 ms (`g4`) and 2,001 ms (`g6`), preview 6,842 ms, memory of one process 137 MB against `g4`'s 141.
- **The network is really loaded** (track 4 looked because of the memory): with a missing file `g6` stops, with the file it makes fewer steps than without.
- **Programs:** `fd2de769` on tracks 2 and 3, `28bbadaf` on 4 and 5, now written into `match/pairs.py`; any other is refused. Invented results again: 48 of 48 right (`results/phase1/second/madeup.txt`).
- **Against Salamence's own files** (`results/phase1/second/against_theirs.diff`): search and both network files are the same, byte for byte; the player and the main program differ where it is meant (not their look share, not their repair of forgotten turns).
- **Still open before the manager is asked:** the 240 whole simulator games (`second/same.sh`), on machine 0 until about 06:35. The four tracks search for faults again meanwhile.
- **A hidden trap:** track 5's unit 2437 of `cleanh` has one game with only that (Showdown refused a switch because of an ability nobody could see; slowest move 2,741 ms). Not a fault by the rule, listed at the next look.


**06:32 UTC, Jan 2: `g6` without its second opinion plays as `g4` in 240 whole simulator games too; the match `second1` may start.**
- `second/same.sh` ended 06:31: `g4`, `g6` without `top` and `g6` with the network but no share and no menus play the same 240 games, 2,817 choices, sum `a4c64ecc7b6680ca`; the real setting plays others. Output: `results/phase1/second/same.txt`. So the whole difference between the two sides of the match is the second opinion.
- **The manager's conditional go** (06:28, after reading everything to `a93f7112f7`): units 1 to 80 on tracks 2 to 5 as soon as this check passes and is committed; one commit for all four tracks; no look before all 80 units are committed unread; the manager recounts from that commit. If a track falls behind, its units may move to another of the four, or to track 1 or 6 once the tests against fooling don't need them, as long as nobody has seen a score and the program's sum had a trial; to be logged.
- **Rule, as written before** ([`SECOND_OPINION.md`](SECOND_OPINION.md)): 16,000 games on real Showdown at two seconds a move, 95%; `g6` goes on if the lower end is above 50; one look. Expected: +1.2, between -0.2 and +2.3. Bad news that stays with any result: it can't put Garchomp ahead of Salamence's newest, which is getting the same change.
- **For Jan 3, the manager's condition:** the runner has changed since `strength2try`, so whoever plays the strength test needs the eight trial games a machine again with the final runner on helpers 1 to 8 (`strength2btry` for `g6`, only after `second1` has held; `strength2try` for `g4`). Development teams, no winner kept.
- New: `second/gather.sh DIR` takes the 80 files unopened from the tracks' branches and says what is missing.


**07:27 UTC, Jan 2: `second1` plays on all four machines; the fault search stands at 43,100 games; a hole in how we count bar 6.**
- **`second1`** (`g6` against `g4`, commit `e5ba9b92c0`): track 3 and 4 since 06:32, track 5 since 06:37, track 2 since 06:41, programs as in the trials. Track 4's machine restarted shortly before 07:13, nothing lost; its unit 41 will show two pairs begun twice. End about 22:00.
- **`g7` is `g6` and the reader together** (`second/g7.sh`, 200 recordings of the reading build, 2,343 decisions, each game played twice with the same opponent): without the second opinion every line and file is `g5`'s, without the reader's lines every line is `g6`'s, with both a first meeting is `g6`'s play; a second meeting plays otherwise, as it must. Two first runs said NOT SHOWN because the reading prints how long it took; that number is now left out. Output: `results/phase1/second/g7.txt`. So the reader's deciding match could be played on `g6` at once.
- **Fault search of `g4`, third look (due at 320 units, 431 were there):** 43,100 games, 864,051 moves, **no fault**; slowest move 2,741 ms, preview 7,031 ms; six pairs begun again after machines had restarted. With the 4,000 before: at 95% fewer than one game in 15,700 has a fault. `results/phase1/cleanh/look3.txt`, files committed unread in `b558ad7607`.
- **Bad news from the same look:** 8 choices refused "for something hidden", in 3 games. Read by hand, 5 of them were no longer hidden: under Imprison Showdown names the sealed moves once and is silent again next turn, and we try one again. By the accepted words of bar 6 only what *no player could have known* is forgiven; `final/read.py` forgives all. In all our games that is 5 games in 118,805, so two or three in the final test's 118,600. **Repair written and tried, not in use:** [`../told/README.md`](../told/README.md). With our real program against a player that seals: the same move again 8 times before, 0 after. The manager decides.

**07:31 UTC, Jan 2: rule for `cleant`, written before its first game.** 600 games in real Showdown at two seconds a move on machine 0 (portable `g4`, no tiles) with the harness that doesn't try a refused move again (`build/told.patch`), 12 units, the fault search's teams and recordings. Both sides are the same, so there is no score.
- **It holds if** no game has a fault (illegal or stand-in move, timeout, crash, a break of the runner, a move over 3 s, a preview over 8 s) and no side is refused the same move twice. Anything else is read by hand before the repair goes further.
- **What it can't show:** refusals are so rare (3 games in 43,100) that 600 games will most likely have none. So it only tests that the repair does no harm in real time; that it works was shown by `told/seal.js`. Real time with tiles stays open.
- It changes nothing in use: whether the repair goes into the build is still the manager's decision (asked ~07:30).

**07:55 UTC, Jan 2: the manager's conditions for the repaired harness are built** (answer of 07:29, [`DECISIONS.md`](DECISIONS.md); what follows was written before any game it applies to).
- **Which harness played.** `match/harness.py`: one sum over every file a player can load from its own engine folder (`harness/` without `node_modules` and `test`, and `data/`). Computed twice, from the folders that played and from commits and patches alone: the same. `g4`, `g6`: `5fc7ff68`; `g4t`, `g6t`: `c15b6b64`; `g5`, `g7`: `0deeb967`; `g5t`, `g7t`: `a68b4db0`; all opponents in `match/harness.txt`. It stands in `match.json` for both sides and is asked before every unit in `pairs.sh`, `play.sh`, `meet.sh` and before every pair in `decide.sh`, and again by the three readers.
- **Every refused choice is written down with its turn** (`match/refused.js`, in `pairs.js`, `meet.js`, `series.js`). Found while writing it: **after three refusals in a row the referee moves in the player's place, and no count of ours showed that.** It now counts as a stand-in move (`referee`). Whether it ever happened in our games can't be told from the old files; 5 was the most refusals in one game, one a turn, so nothing points to it.
- **`final/read.py`:** every refused choice of ours is listed; no score and "BAR 6 IS NOT DECIDED" until `final/refused.txt` says of each whether a player could have known; *known* is a fault. `final/refused.py` shows the game up to the last refusal without its end.
- **`ours.sh` knows `g4t`, `g6` and `g6t`,** with the second opinion's network and settings where it belongs; `build.sh` turns a tree of `g4` to `g7` into the repaired one and back.
- **Tried on made-up results:** `final/madeup.py` all as it must (96 lines; also as if `g4t` or `g6t` were frozen), `match/madeup.py` 56 of 56, `decide/madeup.py` 48 of 48, `decide/flow.sh` as it must, `refused.test.js` 4 of 4. In all three readers "the right program, the old harness" is refused.
- **Still to do:** a trial of `pairs.sh` with real games here in the next gap between two units; `play.sh` and `meet.sh` need a machine with tiles (`tryall.sh`, about an hour, when a track is free); the order to the helpers ([`../told/WHO.md`](../told/WHO.md)).
- **By the accepted words, two of the fault search's 43,100 games have a fault of ours** (units 621 and 2437). "No fault" was the old count.

**08:19 UTC, Jan 2: `pairs.sh` in its new form tried with real games** (commit `592206a9e5`, machine 0, four games): both sides' harness stands in `match.json` (`c15b6b64` twice), every game has its list of refused choices. The order for `cleanu` and the sealing test goes to the helpers now, for the gap after `copy`.
- **`cleant`:** units 1 and 2, 200 games, no fault, no refused choice; slowest move 2,305 ms, preview 6,977 ms. It pauses for the rehearsal and goes on from unit 3 with the new runner.
- **The manager's answer of 07:58:** 800 clean games and the sealing test as in `told/WHO.md`; a second trial against the fixed opponents once, when build and runners are final, latest start Jan 5, 24:00 UTC, track 2 only, at most 40 games, no winner looked at or pushed; before that the same small form against older engines, no permission needed. The builder fills in `refused.txt` before any score, the manager checks every line.
- **Rehearsal of `play.sh`, `meet.sh` and `read.py`** (`OLDER=1`, `final/older.sh`): Salamence v1.3, Dragonite v1.12, Tyranitar v1.10 and Metagross v0.2 in the four's place. It runs here after the builds. This machine has no matrix tiles, so it tries the scripts, not the speed.

**09:26 UTC, the final test's scripts rehearsed from end to end against older engines** (`OLDER=1`, the manager's words of 07:58; machine 0, no matrix tiles, `g4t` as the portable program, commit 3b9e2090c7). Expected: something breaks in a script nobody had run as a whole in its new form. Happened: yes, two faults, both only in the rehearsal's own switch, and none in what the real test would run: (1) `meet.sh` wrote a setting into a variable called `OLDER`, which is also the name of the switch, so the switch was off from that line on; (2) `read.py` named the older engines before the four, and the four overwrote them, so it refused every unit ("not the frozen opponent"). Both mended and pushed before the next game.
- **All of it has now run:** the eight matches of bar 1 and 20 units of bars 3 and 4 (returning, strangers, four habits and none, normal play), 112 counted games. One stop of 8 s in two places: 4 games void, found from the clock record alone and played again. Everything killed once in each runner: it went on where it was. The judge of refusals and the reader of harness sums took every unit. Our side: 719 moves, no refused choice, no fault, slowest move 2,314 ms, slowest preview 6,960 ms. Nobody looked at who won; `blind.py` took the winners out.
- **What it doesn't show:** the four fixed opponents themselves, a machine with tiles, our exact program files (the reader says so in every unit: the real test would have refused this one before its first game). That is what the one allowed trial is for.
- Lost on the way: 35 minutes. The first try stopped because the disk was full (6 GB of finished training games of E1b deleted, they can be made again from their seeds), and three old engines on this machine were unbuilt or built for the processor it had before Dec 31. That happened on this machine only; the helpers build theirs fresh.
- Output: [`../results/phase1/rehearsal/`](../results/phase1/rehearsal/). `final/madeup.py` again as it must for `g3`, `g4t` and `g6t`. Track 1's part of the fooling test `copy` is done (08:37), unread.

**11:47 UTC, the sealing test at full time showed nothing, and why; a better one waits for the manager's yes.** Expected: about 25 first refusals in 90 games and no repeat. Happened (helper 7, 11:22, program `e86c0c89`, harness `c15b6b64`): **no refusal at all**, though a seal was in force at 153 decisions. By its rule that isn't a pass ("so the test bites"). Cause, checked: all test teams are in the program's own book of teams, with the sealing Pokémon's very set in 90 of 90 games, so it knows what is sealed. My quick test of 07:21 had no book; I should have tried the full settings before ordering it. The new form gives that Pokémon three moves no list of its team shows, as in the real case of unit 621; quick tries here: old harness 66 first refusals and 3 repeats, repaired 55 and none. Rule and commands: [`../told/WHO.md`](../told/WHO.md). Quick outputs: `results/phase1/told/wrong/`.
- **`cleanu` so far:** units 1, 3, 4, 5 and 7 are done, 500 games with tiles, no fault by each unit's own line; units 2, 6 and 8 follow when their machines have ended `copy` (helper 6's machine restarted at 11:30, 30 minutes lost, no finished game lost). Read together when all eight are there.
- **`cleant`:** units 1 to 8, 800 games without tiles, no fault; units 9 to 12 go on here.
- **`copy`:** tracks 1 and 6 and helpers 1 to 5 and 7 done, unread; helpers 6 and 8 still play.

**11:49 UTC, the manager's yes (11:48) to the new sealing test, ordered on helpers 1, 3, 4, 5 and 7** from `10903eb726`, 90 games each (numbers 0 to 449). Conditions: the five outputs are pushed whole and read once, together; a machine that restarts plays its same 90 again from the start, and that is said; no games are added, fewer than 100 first refusals together is no pass; one failure and the strength test is played without the repair; no third version. In the log and the final report: **the first sealing test (90 games) showed nothing**, and "the old harness would repeat about 15 times" is a projection from quick games at 300 ms without tiles (6 repeats in 180), not measured at full time. `cleanu` is read only when all eight units are there; the units' own lines are not the result. `copy` is read when all ten parts are committed unread, and the manager recounts before `student` starts. By the manager's clock `second1` ends at 21:00 to 21:30.

**12:07 UTC, the new sealing test FAILS by its rule, over the time of one preview; the repair itself did what it should.** Read once, all five outputs together, committed unread before (`2d0af45e65`, `results/phase1/told/seal2/`). 450 games at full time with tiles, 724 decisions under a seal, **242 first refusals, the same move again never**, nothing else refused, no stand-in, illegal move, crash or timeout, slowest move 2,301 ms. But helper 4 had a **team preview of 8,233 ms**, the limit is 8,000. The rule says: one failure and the strength test is played without the repair, no third version. That stands.
- **Where the 8.2 s come from, likely, not proven:** helper 4's machine had booted 28 seconds before the test began, and `seal.js` has no warm-up, so the program's start (reading its networks from a cold disk) was counted in the first preview. We knew that since Dec 29, 01:42; `pairs.js` and `meet.js` have a warm-up for exactly this reason. I left it out of the sealing test and wrote the 8 s into its rule all the same: my mistake. Signs for it: on all five machines the slowest previews of the two halves, which start together, are within 36 ms of each other (7,611 and 7,647; 7,705 and 7,687; 8,218 and 8,233; 7,048 and 7,051; 7,048 and 7,038), and the repair does nothing before a move has been refused. The log doesn't say in which game it was.
- **What it means for bar 6:** without the repair two or three games with a repeated refusal are to be expected in the final test, so bar 6 passes in under 1 in 10.
- `cleanu`: unit 2 is done too (12:05); units 6 and 8 wait for `copy`.

**12:10 UTC, the manager's answer (12:08): the failure stands for the strength test, the build frozen on Jan 8 is decided separately, and two corrections of mine.**
- **Strength test, its trials and `pairs.py`: without the repair.** Done: `TOLD=1` is out of `strength2`, `strength2b` and both trial jobs, the reader expects the harness of `g4` or `g6` there and refuses the repaired one (`match/madeup.py`, 56 of 56 right). `cleanu`, `cleani` and `cleant` keep it: they are the repair's own clean games. No third sealing test.
- **The repair may be in the frozen build only if all of this holds** (written by the manager before `cleanu` was complete or read together): **A.** `cleanu`, all 800 games, holds by its own rule, read once, today. **B.** The cause of the slow previews is shown with the *old* harness, by Jan 4, 24:00 UTC: warm-up lines from starts shortly after a machine booted, or one fresh cold start; the first preview at least 1 s slower than the same program's next warm one; the list of every start looked at is pushed, also of those that don't show it; beside it the slowest preview after warm-up in the fault search's 43,100 games (7,031 ms). **C.** The one unseen trial against the fixed opponents (track 2) is played with exactly the frozen build, without a fault and with nothing over 3 s or 8 s on our side. **D.** The final report names both sealing tests with their outcomes ("showed nothing"; "failed by its rule, previews over 8 s on one machine") and says the strength test was played without the repair. If A, B or C fails, the repair stays out and bar 6 is reported as it then is. If `g6` holds tonight, A is needed again for `g6t` (the 600 clean games already planned).
- **Correction 1: two previews over 8 s, not one.** Helper 4's halves show 8,218 and 8,233 ms. My entry above and my message said one.
- **Correction 2: "the harness only acts after a refusal" was wrong.** `told.js` also marks moves the sealing Pokémon has shown or has on its open sheet, before any refusal; in my own run of `same.js`, 3 of the 5 games that differ have no refusal in the repaired run. Right is: it acts only while Showdown says a seal or a hidden trap may be in force; 5 of 1,500 stub games differed, all five with a seal or a refused trap. So the strength result carries over in practice (the same program file, rare cases). That is an argument, not a measurement.

**13:15 UTC, Jan 2: `cleant` HOLDS; the list of cold starts for condition B, boot not yet shown.**
- **`cleant`, read once at 13:12:** 12 units, 1,200 games at full time on machine 0 without matrix tiles, the repaired harness on both sides: no fault, no refused choice, slowest move 2,496 ms, slowest preview 7,030 ms. It shows that the repair does no harm here; no refusal came up, so nothing about its use. Raw in [`../results/phase1/cleant/`](../results/phase1/cleant/).
- **Condition B, every start of the old harness we have on disk:** `told/cold.py` reads the warm-up line that `pairs.js` writes before its first game and compares it with the first counted game of the same two programs. 1,912 starts from seven jobs (`clean`, `clean3`, `clean16`, `cleang`, `cleanh`, `strength1`, `repair1`), 1,906 with a next game; none left out. Warm-up slower than the next game by 62 ms in the middle, under 529 ms in 99 of 100, **at least 1,000 ms in 6 starts, which are both processes of three units:** `cleanh` 1401 (8,155 and 8,146 ms against 6,854 and 6,864), 827 (8,095 and 8,090) and 831 (7,869 and 7,892). So the old harness too has first previews over 8 s, and never again after the warm-up (slowest 7,031 ms in the fault search's 43,100 games).
- **Still missing:** that those three machines had just booted. Units 827 and 831 began 7 and 10 hours after the unit before them on the same machine, unit 1401 was its machine's first. That fits a boot and doesn't show one. Helpers 5 and 8 are asked for their records (13:16). If there is none: one fresh cold start with the old harness, as the condition allows. The whole list: [`../results/phase1/coldstart/starts.csv`](../results/phase1/coldstart/starts.csv).

**13:25 UTC, Jan 2: my guess about the slow first previews was too simple; one fresh cold start, rule and expectation before it.**
- **Helper 5's records (13:16) speak against "the machine had just booted":** unit 827 began 2 h 42 min and unit 831 4 h 43 min after the last boot. Both followed hours of other work (`copy2`, `switcher2`) and were the first start of our program since. Helper 8 (unit 1401) hasn't answered yet.
- **What the list shows instead:** the slow starts are nearly all the first unit of a job on its machine, and the two processes that start together end their first preview within about 20 ms of each other. That fits files that aren't in memory and come from a slow disk, after a boot or after long other work; the preview itself reads `usage.json`, `dex.json`, `infer.js`, the program and four network files before it can search. **Not shown either:** on machine 0 the same start is no slower after our files have been dropped from the page cache (7,026 and 7,052 ms against 7,022 and 7,016), so the disk here is fast enough, or it is something else.
- **One fresh cold start, as condition B allows,** now on helper 5, whose machine booted at 13:15:36 because my question woke it and has touched none of our files since: `told/coldstart.sh`, old harness and program of `g3`. Start 1 cold, start 2 the same at once, start 3 after our files were dropped from the cache, start 4 the same at once; two processes each, beside them what was read and for how long (`told/slowread.js`).
- **Rule, before it runs:** condition B is met by it only if in start 1 the slower warm-up preview of a process is at least 1,000 ms slower than the slower preview of that process's next game, in at least one of the two. Anything less is "not met", and this is the one cold start; another one only if the manager agrees. Starts 2 to 4 decide nothing. **Expected:** slower by 200 to 1,300 ms; at least 1,000 in about 1 of 3 (of the five machines of the sealing test one was).

**13:31 UTC, Jan 2: the fresh cold start is NOT MET by its rule, by 75 ms; the cause is visible in it all the same.** Helper 5, run once, 13:25:42, 23 s after the machine had booted (it booted again when the order woke it, 13:25:20), old harness and program of `g3`. Output whole: [`../results/phase1/coldstart/helper5.txt`](../results/phase1/coldstart/helper5.txt).

| Start | Warm-up previews, slower one of each process | Next game, slower one | Slower by |
|---|---|---|---|
| 1, nothing read since the boot | 7,781 and 7,792 ms | 6,866 and 6,867 | **915 and 925 ms** (needed: 1,000) |
| 2, the same at once | 6,952 and 6,965 | 6,854 and 6,945 | 98 and 20 |
| 3, our files dropped from the page cache | 6,992 and 6,967 | 6,862 and 6,857 | 130 and 110 |
| 4, the same at once | 6,941 and 6,919 | 6,870 and 6,892 | 71 and 27 |

- **Expected** 200 to 1,300 ms, at least 1,000 in 1 of 3. Happened: 915 and 925. By the rule written before: not met, and no second try without the manager's yes.
- **Where the time goes, measured:** in start 1 our program needs 581 to 622 ms from its start to its first answer, in starts 2 to 4 it needs 27 to 75; the runner needs 2.7 s to load its files instead of 0.5 to 0.6. Single small files take 60 to 150 ms to read. So it is the **first read of our files since the machine came up**. Dropping them from the page cache doesn't bring it back: once read, they come quickly.
- **Helper 8's records (13:21):** unit 1401 began 73 s after its container's run had started (06:35:17 on Dec 31, after three hours down; the boot itself is inferred, no `uptime` of that moment is kept). Its first previews were 1,301 and 1,282 ms slower than the next, with the old harness, one of them 8,155 ms. Unit 1427 (549 ms slower) began 7 hours after a boot.
- **So:** of the six starts at least 1 s slower, two (unit 1401) followed a boot by about a minute, four (827, 831) came 2 h 42 min and 4 h 43 min after one, as the first start of our program after hours of other work. "Just booted" was too narrow; "our files not read for a long time or never since the boot" fits all of them. For the four that stays an inference.
- Whether condition B holds (unit 1401 is a start from disk shortly after a boot and over 1 s; the fresh one isn't over 1 s) is the manager's to say.

**13:38 UTC, Jan 2: the manager's answer (13:33): condition B holds, by unit 1401. And every program start in the final test now has to show its warm-up.**
- **Why B holds:** the condition named two ways joined by "or", and a warm-up line on disk from a start shortly after a boot is the first. The manager opened unit 1401's raw file (8,146 and 8,155 ms, next game about 6,850) and recounted `starts.csv`: the same numbers. That unit was played before the repair existed, so the repair can't be the cause there.
- **Its weak sides, to be written wherever B is named:** (1) the fresh cold start stays NOT MET by its own rule (915 and 925 ms), B doesn't rest on it; (2) for unit 1401 the boot is inferred from the environment's log, no `uptime` exists; (3) shown is that the old harness too goes over 8 s in the first preview after a start, and never in a counted game after the warm-up. Not shown: that this is what happened on helper 4 in the sealing test. "Files unread for hours" is an inference for units 827 and 831.
- **Open for the frozen build:** A (`cleanu`, once unit 6 is in) and C (the one trial with exactly the frozen build).
- **The manager's question, does every start in the final test go through the warm-up?** Looked at every path. `pairs.js` (bar 1, `play.sh`): programs are started in one place, for a new process or a new memory of 50 pairs, and the warm-up follows at once. `meet.js` (bars 3 and 4): one place, the same. A restart of the machine, a kill and a void game all end the process, so they come back through that place. A warm-up preview never enters a counted game's times.
- **Two holes found and closed:** (1) `WARM=no` in a machine's environment would have switched the warm-up off without a word; `play.sh`, `meet.sh`, `pairs.sh` and `decide.sh` now drop that variable. (2) Nobody would have noticed a missing warm-up; now every counted game carries what the warm-up of its programs took (`warm`), and `read.py` refuses a game without it. The report shows the slowest warm-up preview beside the counted ones, "not counted". `final/madeup.py`: three new cases, all as they must; `match/madeup.py` 56 of 56.
- **One thing it can't cover:** if a program crashes in the middle of a counted game, the harness starts it again at once, without a warm-up. That is a fault of its own by bar 6, whoever's it is.
- The whole rehearsal against older engines runs again on machine 0 with these runners (void games, a kill, all jobs), about two hours.

**14:07 UTC, Jan 2: `student` in new hours, three parts in halves** (the manager's proposal of 14:01, before any game of it; it is played only if `copy` holds).
- **Why:** my "about 11 hours" was right for the average and wrong for the slowest. By `copy`'s status lines a whole part would take from 8 hours (track 1) to about 15 (helper 6), and the strength test waits for helpers 1 to 8.
- **What:** helpers 2, 6 and 8 play the first four runs of their part, tracks 5, 3 and 4 the last four once `second1` is over. Table, commands and checks: [`../tracks/port/fool/WHO.md`](../tracks/port/fool/WHO.md). The program is untouched (`src.sum` made again: the same); changed are the runner's range and branch, the gathering script and the reader's list of files.
- **Hours, if it starts at 15:00:** helpers 2, 6, 8 free between 21:30 and 24:00, track 1 at 23:00, track 6 at 00:35, helper 4 at 01:10, helpers 1, 3, 5, 7 between 02:40 and 03:20, tracks 3 to 5 by about 03:00 to 04:00. Without the split the last one would have ended about 06:30.
- **Manager's check of the warm-up in the code: accepted** (14:01).

**14:12 UTC, Jan 2: the manager (14:08) accepts the split of `student` and says yes to two questions.** (1) Helpers start the strength test one by one, under the limits now in [`STRENGTH_G4_WHO.md`](STRENGTH_G4_WHO.md). (2) The trial `strength2try` is played again with the final runner (commit `76e4c0fb3b`), now, on the seven idle helpers, helper 6 later. Ordered at 14:12.
- **Used-up games, for the final report:** these are games against Salamence v1.6, one of the four fixed opponents: first trial 64 games (Jan 2, 04:00), this one another 64, development teams, no winner kept or looked at, nothing chosen from them. `strength1` (16,000 games, Dec 29) stands there already.
- `pairs.js` and `pairs.sh` stay as they are from here on. If they change because of a fault, this trial counts for nothing and is played again.

**14:16 UTC, Jan 2: the final test's scripts rehearsed a second time, with `g6t` and the stricter runners: nothing broke** (13:39 to 14:12, machine 0, no matrix tiles, older engines in the four's place, runners of `a8a40684f4`). Expected: it runs through; perhaps a slip in the new check. Happened: no slip.
- All eight matches of bar 1 and every job of bars 3 and 4: 112 counted games, 690 moves of ours, no fault, no refused choice, slowest move 2,365 ms, slowest counted preview 6,988 ms. Four games void after the 8 s stop and played again; everything killed once in each runner, both went on.
- **Warm-ups: 64, exactly as many as programs were started** (16 processes of bar 1, 40 arms, 4 after the stop, 4 after the kill). No counted game without one. The slowest warm-up preview was 7,158 ms, slower than any counted one, as it should be.
- It is the first time `g6` with its second network has gone through these scripts. Nobody looked at who won. It doesn't show the four opponents, a machine with tiles or the exact program file; that is the one allowed trial's job. Output: [`../results/phase1/rehearsal/g6t/`](../results/phase1/rehearsal/g6t/).

**14:19 UTC, Jan 2: the strength test's trial with the final runner: seven of eight machines without a fault** (`strength2try`, units 17 to 26 and 29 to 32, 56 games against Salamence v1.6, commit `76e4c0fb3b`; helper 6 follows after `copy`). Slowest move 2,305 ms, slowest counted preview 7,008 ms; 28 warm-ups, the slowest 7,542 ms. Every unit's record: our program `e86c0c89` (`5b0040e4` on helper 3) with harness `5fc7ff68`, without the repair; Salamence `6b259541` (`3ffd7025`) through `00070c1b`; **runner `04aea7a9` on all seven.** The strength test is played with that runner sum or the trial counts for nothing. The units hold no winner, nobody has looked at one.
- Helper 4's machine had booted 25 s before its start and showed only 250 ms more in the warm-up; so a boot alone doesn't make a slow first preview every time.

**14:32 UTC, Jan 2: `copy`, the first test against fooling, HOLDS by a hair, and the reader really gives something away.** Read once after the commit `d44fc504c4`; 8,000 games a side, 40 pairs of runs; recounted here with a second program, the same numbers.
- **An exact copy that also holds everything the reader has learned takes 1.88 ± 1.42 points more from it than from its twin [+0.45, +3.30]** (73.65 against 71.78). The line was +2 in the middle: **held by 0.12 points.** The upper end is under +4, so the sentence "may give away up to X points to an exploiter" isn't required by the rule.
- **Expected** +0.5 (-2 to +4), 75% that both tests hold (the rule's page; "about 85%" for this one alone, which stood here for three minutes, was nowhere written down beforehand, so it is taken out). Happened: in the range, at its worse half. Where the true loss lies nobody can say closely: about 4 chances in 10 that it is over 2, about 1 in 250 that there is none. In odds +0.095 for the exploiter.
- **The sentence that stands beside every later claim for the reader:** "An exact copy of it, which also knows what it has learned, takes 1.9 ± 1.4 points more from it than from the same build without it: within the line set beforehand (2), but a real loss; simulator games."
- Deciding nothing: most of it comes early (games 1 to 10 +4.1 ± 3.8, 11 to 25 +4.3 ± 3.2, 26 to 50 +1.6 ± 3.2, 51 to 100 +0.9 ± 2.0), open sheets +1.4 ± 1.9, closed +2.4 ± 2.3. The reader plays another move than the search's in 21% of the turns.
- **Bar 2** was out of reach already (an exact copy may take 55); with the reader it is further away by these 1.9.
- No game missing, no fault, one machine restarted (helper 6, 30 minutes lost, no finished game). Output: [`../results/phase1/fool/copy.read.txt`](../results/phase1/fool/copy.read.txt). `student` waits for the manager's recount.

**14:35 UTC, Jan 2: the manager's recount of `copy` is the same (+1.875 ± 1.426, every game once, all 20 files equal to the machines' branches): it holds, narrowly. `student` goes.**
- **The sentence beside every claim for the reader, in the manager's words:** "An opponent who owns an exact copy of it gains 1.9 ± 1.4 points more; the limit set beforehand was 2." It replaces mine above.
- **Nothing is tuned on it.** The reader stays as it is for `student` and the deciding match.
- **Beliefs written now, before `student`'s first game:** `student` 0 (-3 to +3.5), holds 82 in 100 ([`fool/README.md`](../tracks/port/fool/README.md)); the deciding match +3.0 (0 to +6), passes 68 in 100; the reader's whole road into the build of Jan 8 about 16 in 100 ([`READER_MATCH.md`](READER_MATCH.md), section 8).
- **Ordered with commit `76e4c0fb3b`:** helpers 1, 3, 4, 5, 7 whole parts, helpers 2 and 8 first halves, track 1 part 0, track 6 part 9 after stopping its fault search; helper 6 first its clean unit and its two trial units, then `6a`. Tracks 5, 3, 4 play the second halves after `second1`.

**14:52 UTC, Jan 2: `student`, the second test against fooling, runs on nine of ten machines** (commit `76e4c0fb3b`; track 1 since 14:38, helpers 1 to 5, 7 and 8 since 14:39, track 6 since 14:49; helper 6 follows with `6a` after its clean unit and its trial units). Each played the fixed games as in `same.sum` before its first run.
- **On four machines the program file is another one than in `copy`** (helpers 1 and 7 `e57d07a9` for `18983601`, helpers 3 and 4 `918ec191` for `420776b9`). Asked at once. **Cause:** the helpers had gone down while idle and came up at 14:36 on another processor: helper 1 was on model 167 and is on 207, helper 3 the other way round; helper 5, whose file is the same, is on 167 still. The compiler tunes for the processor it finds (the instructions it may use are the same on both, by its own list), and libraries built earlier stay as they were, so there are four files: main part and libraries each for one of the two. For helpers 4 and 7 this is inferred from the same sums, not asked.
- **Why it doesn't matter here:** steps are fixed, and the 16 fixed runs come out the same in every move on all nine machines. All four files have passed that check, and the copy and its victim agree byte for byte in it.
- **What it means for tonight:** `g4`'s file on the helpers isn't built again when only the processor changes, so its sum stays known (shown by the trial at 14:12 to 14:17). `g6` has never been built on a helper: it gets its sums, one for each kind of processor, with the clean games (`cleani`) that were due anyway, before any game that counts.
- **Fault search on track 6** ended for this: units 1619 to 1633 since 09:35, by each unit's own line no fault; not read yet.

**14:55 UTC, Jan 2: `cleanu` HOLDS: 800 games with the repaired harness and matrix tiles, no fault** (read once after the commit `45043c9ae0`; rule: [`told/WHO.md`](../told/WHO.md)). All eight units are the same bytes as on the machines' branches.
- **Bad news first: no choice was refused in any of the 800 games, by nobody.** So these games show that the repair does no harm. That it helps, they don't show; for that there is only the second sealing test (242 refusals, none tried twice), which failed by its rule for another reason.
- No illegal or stand-in move, timeout, crash or break of the runner, no mended or odd turn; slowest move 2,365 ms, preview 7,032 ms. 16,131 moves, 400 games closed, 400 open, half of them with tournament teams. With `cleant`'s 1,200 games without tiles that makes 2,000 without a fault.
- **What 800 clean games can rule out:** a fault in more than about 1 game in 270 (95%). The fault search found its two in 43,100, so rare faults aren't excluded by this.
- **Condition A of the manager's three is met for `g4t`.** If `g6` holds, it is asked again of `g6t` with the 600 games of `cleani`. Open: C, the one trial against the four fixed opponents with exactly the frozen build.

**15:02 UTC, Jan 2: the strength test's trial with the final runner is complete: all eight machines, 64 games, no fault.** Helper 6's units 27 and 28 (14:54 to 14:57): slowest move 2,278 ms, counted preview 6,913 ms, four warm-ups (slowest 7,121 ms), our program `5b0040e4` through `5fc7ff68`, Salamence's `3ffd7025` through `00070c1b`, runner `04aea7a9` as on the other seven. No winner is kept. Helper 6 goes on with `student`, part `6a`.
- **The manager (14:56)** has recounted `cleanu` with its own code: condition A holds for `g4t`. And the reader's deciding match is played **without the repair in both arms**; what that asks for stands in [`DECISIONS.md`](DECISIONS.md) and in the match's rule ([`../tracks/port/decide/README.md`](../tracks/port/decide/README.md)).
- **Done for it:** `read_decide.py` holds the sum `0deeb967` itself for our side, in both arms, and refuses any other before a pair and at the look. 48 made-up cases right (the repaired harness in one run: no look); `flow.sh`, the whole match with a stand-in for the games: all as it must. The build and its program sums (`WANT`) still have to be written in after the trials; until then it takes nothing.

**15:05 UTC, Jan 2: rule for `clean6p`, before its first game: `g6` as on the ladder's machine, 600 clean games.**
- **Why now:** machine 0 is free until the draw at midnight. If `g6` holds `second1` tonight, the newest build may go to Stockvish Bot only after 600 clean games of its portable program in real Showdown (the owner's words of Jan 1, 04:32; the manager's condition). `g4` has them (`cleanp`), `g6` hasn't. Played beforehand they save two hours; if `g6` doesn't hold, they were for nothing and nothing is done with them.
- **What:** `cleanp` as it was for `g4` (units 1 to 6, 100 games each, closed and open in turn, development teams, 2 s a move, 6.8 s a preview, no tiles, the ladder's book of teams), with the portable `g6p` and the wide network `wr1` as second opinion, on both sides, through `g6`'s harness without the repair. Script: [`../second/clean6p.sh`](../second/clean6p.sh); `pairs.sh` isn't touched, since the strength test needs exactly its bytes.
- **Passes if** no illegal or stand-in move, timeout, crash or break of the runner, no move over 3 s, no preview over 8 s. Refusals for something hidden are listed. One look, after unit 6. Both sides are the same: nothing about strength, and nothing about `second1`, which stays closed.
- **Expected:** no fault; more memory than `g4`'s 158 MB for one program, since it holds a second network.
- **It doesn't replace** `cleani` (600 games on each kind of helper, with tiles, with the repair), and it sends nothing to the ladder: that also takes the integrator's timing check with both networks.

- **17:19 UTC, `clean6p` HOLDS: 600 clean games of the portable `g6` (no tiles, program `3c8e22cc`).** Raw in `f36c3e6192`, committed unread, read once (`results/phase1/clean6p/read.txt`): 300 games with closed and 300 with open sheets, 12,697 moves, no illegal or stand-in move, no timeout, no crash, no break of the runner, no refused choice by anybody. Slowest move 2,549 ms, slowest preview 7,016 ms. Most memory of one engine 141 MB. At 95% it excludes only faults in more than about one game in 200. Says nothing about strength: both sides were the same, and nobody has seen anything of `second1`. Used only if `g6` holds `second1` and the manager has recounted it; before the ladder the integrator still has to time it with both networks on its own machine. **`second1` at 17:00: 51 of 80 units; `student`: all ten machines play.** Track 1 had pushed nothing for 107 minutes at 16:27: harmless, a file there grows only when a whole run of 200 games ends, and a track commits only changes; its first run arrived at 16:39. The watch's limit for tracks 1 and 6 is 195 minutes while `student` runs.

- **20:19 UTC, `student` takes longer than I had said: whole parts end about 05:00 to 10:00 on Jan 3, not 23:00 to 04:00.** Counted from the line counts of the hourly copies, no score seen: a block of four runs in one arm (800 games, a fourth of a whole part, half of a half) took at most 3 hours on helpers 3 and 4, 3 to 4 on helpers 2, 6, 7 and tracks 1 and 6, 4 to 5 on helpers 1 and 8, over 5 on helper 5; about 3.7 on average, against 2.6 by track 4's timing of a few games. A block waits for its slowest run, and how long a game lasts depends on the two teams. Halves 2a, 6a, 8a: about 22:00 to midnight; the second halves on tracks 5, 3, 4, started after `second1`: about 05:00 to 08:00. Nothing in the test changes. The strength test needs all eight helpers, so it starts on Jan 3 in the morning at the earliest; its last start is Jan 4, 15:00, the deciding match's Jan 4, 24:00.

- **20:24 UTC, strength test: a rule for handing units over, a collecting script, and the trials' files.** The manager (20:22) allows helpers 2, 6 and 8 to start alone, the others as they come free from the fooling test; units may move only by a rule written before the first one. It stands in [`STRENGTH_G4_WHO.md`](STRENGTH_G4_WHO.md): a late helper gets only as many of its ten as it can end in time, the rest go to 2, 6 and 8; a unit once ordered to a machine doesn't move; only the clock decides. `match/gather.sh DIR JOB UNITS` fetches the units unopened from the eight helpers' branches and refuses a unit on two branches, a missing one, a missing branch and a folder that isn't empty (each tried on invented branches, and on the trial's real ones). It is not among the files of the runner's sum. **The trials' raw files are in the repo now:** `results/phase1/strength2try/`, units 1 to 32 from all eight helpers, 128 games, 2,650 moves, no fault; units 1 to 16 with the runner before (`db2c3a6c`), 17 to 32 with the one that counts (`04aea7a9`, harness `5fc7ff68` and `00070c1b`), slowest move 2,305 ms, preview 7,008 ms. They hold no winners. Still separate: the manager's go, after `second1` is recounted and the draw, its sum, the list check and the made-up cases are in one commit.

- **21:26 UTC, `second1` read once: `g6` HOLDS against `g4`, 51.54 ± 0.70 [50.84, 52.24].** All 80 units were committed unread in `f8ba32fd3c` (21:25); then one look with `pairs.py`. 16,000 games of real Showdown at 2 s, by pairs, 95%. Needed: a lower end above 50. Counted again by other code from the same files: 51.538 ± 0.700, 8,000 whole pairs, settings, seeds, sheets and teams of all 80 units as the rule says. By memories 51.54 ± 0.71. Output: `results/phase1/second/second1.read.txt`. The manager recounts before anything is built on it.
  - **Expected beforehand:** +1.2 (-0.2 to +2.3), 75 in 100 that it holds. It came at +1.54.
  - **Bad news first. It doesn't make Garchomp better than the newest Salamence:** the idea is Salamence's, and its candidate for v1.8 has the same change. It is a gain over our own `g4` on the development teams, on machines with tiles; nothing about people, other engines, or the ladder's machine, which searches about a third as deep. **Closed sheets alone: 50.91 ± 1.00 [49.91, 51.91], not shown.** Open sheets: 52.16 ± 0.98.
  - **Faults:** none on either side, no void pair, no break of the runner; 343,653 moves, slowest 2,706 ms, preview 7,014 ms. Two pairs of unit 41 were cut off by a restart of track 4's machine and begun again; each kept its first game's winner.
  - **Refused choices:** 12 in five games, `g6` 9 and `g4` 3, all under an opposing Farigiraf's Imprison, read by hand (units 1, 15, 59, 79 twice). In two of them the same seal was run into again on later turns (unit 15: seven times by `g6`; unit 79: twice by `g4`). That is the known hole in the harness, mended by `told.patch`, which this match was decided to be played without. In the final test without the repair such a game would count against bar 6.
  - By program file, described only: tracks 4 and 5 52.08 ± 1.00, tracks 2 and 3 51.00 ± 0.98; the difference, 1.08 ± 1.40, is within chance.
  - **Next, by the rules fixed before:** the manager's recount; then 600 clean games of `g6` with the repaired harness on each kind of helper (`cleani`), its sums into `final/programs.txt`, eight trial games a helper (`strength2btry`), and `g6` plays the strength test in `g4`'s place (`strength2b`), once.
- **`student`'s second halves have begun:** `2b` on track 5 at 21:18, orders for `6b` (track 3) and `8b` (track 4) at 21:25. Track 2 went on with the fault search of `g4` from unit 2640.
