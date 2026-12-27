# Evidence behind the plan (Phase 1, Dec 26)

The plan is `PLAN.md`. This file holds the numbers for every idea in the brief: a quick test, or a reasoned no. Per-pair files are in `results/phase1/`; rules, results and corrections are in `LOG.md`; the final test is in `FINAL_TEST.md`.

**Later the same day (21:55 UTC), where this file is out of date:**
- Versus finished Salamence v1.4 against the newest engines, its score: Dragonite v1.9 62.8 ± 2.4 closed and 59.5 ± 2.1 open, Tyranitar v1.10 60.0 ± 2.0 closed and 54.9 ± 2.1 open (v1.2 on the same pairings: 56.1, 56.5, 55.2, 56.1). So v1.4 gained **+5.7 ± 2.0 points closed** and +0.9 ± 1.9 open on v1.2 (`lab/versus_gain.py`, `results/phase1/versus_gain.out`). Sections 1, 2 and 10 say less than that.
- The base match: Salamence v1.4 51.9 [49.3, 54.6] against Metagross v0.2 over 1,200 games.
- Both levers failed at full depth: section 3's at 49.3 ± 2.4, section 7's judge at 51.1 ± 2.0 although its error fell by 1.3 points.

**How to read it**
- *x ± y*: the truth is very likely (95%) within y of x. *Not shown*: that range includes no gain.
- **Lab** is our simulator with **Metagross's engine, not Salamence's**: its network n122, 100 search steps (at 2 s a move our engines make 2,400 to 4,000), always the likeliest move, development teams, 600 games unless said. 600 games find a true gain of 5 points four times in five (6 to 7 where two runs are compared, as in section 2); a true 3 points usually ends "not shown".
- **On record** was measured by an earlier project; the source is named.
- Nothing here was played against a person. "Human-like" means two networks that copy people or ladder players.

## 1. Which engine is strongest, and the setup check
- Salamence v1.2 against the newest two, matches still running (09:58 UTC): Dragonite v1.9 56.8 ± 2.4 open and 54.8 ± 2.7 closed; Tyranitar v1.10 57.0 ± 2.5 open and 55.3 ± 2.5 closed.
- **Salamence v1.4** came out on Dec 26 at 11:01 UTC. On the same 1,200 games it is level with v1.3 (-0.2 [-3.8, +3.3]) and +2.1 [-1.5, +5.7] over v1.2: not shown to be stronger than either. It has not met the newest version of any other engine, and it has never played open sheets in Showdown (the best-of-three ladder still runs v1.2). Its change is for ladder opponents.
- Metagross v0.2 against Salamence v1.1, 2 s a move: closed 50.1% over 1,200 games, open 47.7% over 1,200 (Metagross's log). It has never met v1.2, v1.3 or v1.4.
- On the ladder they can't be told apart: Salamence v1.2 against Dragonite v1.8 with the same team, +15 ± 83 rating points.
- **Setup:** the simulator reproduces two recorded results of n122 against Salamence v1.1 to the digit (49.5% and 50.7%, 600 games each). In real Showdown, 2 s a move, closed sheets, 120 games: Salamence v1.2 against Dragonite v1.8 55.8 [48.1, 63.6], on record 60.2 ± 2.3 (2,250 games, other teams). No fault of any kind; slowest move 2.2 s, slowest preview 8.3 s with a budget of 8.0.

## 2. Predicting the opponent's next move

| Test (lab) | First guess right | Score | Gain on the same games |
|---|---|---|---|
| Told the move, fully trusted: always right | 100% | 84.0 ± 2.8 | ceiling |
| … right 1 time in 2 | 61% | 60.5 ± 3.5 | |
| … right 1 time in 4 | 41% | 49.0 ± 3.4 | |
| … right 1 time in 10 | 33% | 44.8 ± 3.3 | |
| Right 1 time in 4, half trusted | 41% | 48.8 ± 3.4 | none: closed between engines |
| Our own search in the other seat, against Salamence v1.1 | 34% | 49.3 ± 3.4 | -1.2 ± 4.5 |
| An exact copy of Salamence v1.1, against it | 42% | 55.0 ± 3.6 | +4.5 ± 4.7 |

| Learned habits and models of people (lab), new seeds in brackets | Without | With | Gain on the same games |
|---|---|---|---|
| Learned habits against Salamence v1.1 | 50.5 ± 3.4 | 50.7 ± 3.4 | +0.2 ± 4.6 |
| Learned habits against a network that copies people | 85.0 (85.3) | 89.5 (91.5) | +4.5 ± 2.9 (+6.2 ± 3.3) |
| Learned habits against the shared model of ladder players | 90.8 (92.5) | 94.0 (96.0) | +3.2 ± 2.7 (+3.5 ± 2.4) |
| A general model of people against the same | 90.8 (92.5) | 93.8 (95.2) | +3.0 ± 2.5 (+2.7 ± 2.6) |
| **Habits on top of that general model** | 93.8 (95.2) | 95.0 (96.2) | **+1.2 ± 2.3 (+1.0 ± 1.8)** |

- Rows 2 to 4 are gains over an engine with **no** model of people. Salamence has had one since v1.3, so the last row is what habits would add: not shown. At a 95% win rate little can show; at an even match the same change would be about 6 points, also not shown.
- **What the told-move rows do and don't show** (added Dec 27): that way of using a prediction costs 8.7 points before any signal arrives (41.3 ± 3.3 with an empty signal). On the same pairs the signal that is right 41% of the time was worth +7.7 ± 4 over the empty one, which only paid the cost back. So the rows say what this use is worth, not that a prediction needs to be right half the time. No better use is shown either.
- **How good real predictors are today:** first guess right 34% of the time against Salamence v1.1 (28% without asking our own search) and 12% against the model of ladder players (10% without any model of people).
- The general model in the last two rows is a network that copies people, inside Metagross's engine. It is like Salamence's, not the same.
- On record, against this lever: on real ladder turns Dragonite's network that was told who the opponent is predicted regulars much better and played no better; habits after turn 2 were worth +0.1 [-0.4, +0.6].
- On record: Salamence v1.3's model of ladder players predicts 0.26 nats a turn better than its own policy, and took 64.2% to 70.2% against a human-like player in its simulator (24 steps).
- On record: Metagross's habit learning at 60 ms a move: 82.8 → 92.3 against a rule-based player, 58.5 → 78.2 against a network that always plays its likeliest move, 60.5 → 61.3 against a searching engine.

## 3. Planning for an opponent who can't see our sets
When the engine works out the opponent's reply, 30% of the weight goes to a version of them that has to guess our sets and our back two.

| Test, closed sheets | New way against old |
|---|---|
| Lab, first run, 1,200 games | 54.4 ± 2.5 |
| **Lab, new seeds, 600 games** | **52.8 ± 3.6** |
| Lab, 60% of the weight, the same new seeds | 54.5 ± 3.7 |
| On record: Metagross in Showdown, 0.5 s a move, this **together with** better set guesses, against itself, 1,000 games | 52.6 [49.8, 55.4] |
| On record: the same two together, against Dragonite v1.8, 200 games | -2.5 [-11.6, +6.6] |
| Lab, hiding only our sets, not our back two (first seeds and new ones, 1,200 games) | 54.2 ± 2.5; the same as hiding both (-0.3 ± 3.3), so this simpler half gets built |
| **Lab, open sheets**, where only our back two are hidden, 1,200 games | 50.7 ± 2.4: no lead |
- Judged on the new seeds alone it is not shown. Alone it has never been played in Showdown.
- Metagross v0.2 already plays this way with closed sheets. The other three don't.
- **Warning from the record:** three earlier levers that also answer a guessed opponent looked better in the simulator, and none was shown at full time: Metagross's `lean` (up at 400 search steps, 42.8 ± 3.4 at 1,600), Salamence's ladder model against engines (+2.3 [-1.3, +6.0]), and its models fitted to one engine.
- **At full search depth (1,600 steps a move, 1,200 games, new seeds) it scored 49.3 ± 2.4. Dropped by its rule** (under 50%). The gain belonged to the shallow search.

## 4. Hidden sets

| Test (lab, closed sheets) | Items right | Whole set right | Against the usual six guesses |
|---|---|---|---|
| Everything known, the back two included | 100% | 100% | 60.8 ± 3.4 |
| Known for 60% of their Pokémon | 84% | 76% | 53.7 ± 3.3 |
| Known for 30% of their Pokémon | 72% | 58% | 54.2 ± 3.3 |
| The lab's usual guesses | 60% | 40% | 50 |

- Our engines already guess 70 to 76% of the items of a team they never met, 90% after one to four meetings and 98% after five to nineteen (Dragonite's log). That is the level of the 30% row, and going on to the 60% row gained nothing more here. So I expect 1 to 2 points at most for them. How often Salamence itself is right on teams it never saw has not been measured; that would be the first step.
- All four engines already guess sets from damage, speed and items (the shared match program does it for them). From **choices not made**: Metagross wrote it, saw no change on rule-based players' games, and never played it in a match. Not tested.

## 5. Training on only what a player can know
Twins with the same small network, start, seeds and hour of training, 480,000 games each. The one that saw only what a player can know scored **49.1 ± 0.9** against the one that saw everything (10,000 games). Closed by its rule. Limits: no search on either side, and the back two known to both.

## 6. Learning from results, leagues, exploiters
- The twin that saw everything, against its starting network: 50.1 ± 0.8 without search, 46.8 ± 3.3 inside the search. The other twin 49.2 ± 1.1 without. No gain found in 480,000 games.
- A network taught only to beat n122's likeliest move, 360,000 games in 26 minutes: 53.9 ± 0.8 without search on either side, **47.3 ± 3.5 inside the search**. What it learned did not survive. **All tests inside the search together** (three networks, four tests, 2,400 games): 47.0 ± 1.8 against the network they started from, so worse on average. **I ran no league**; that a league of such networks would fail too at our scale (one small network, about an hour each) is my conclusion from this.
- On record: the 43rd of Metagross's 122 networks still scored 49.2% against the last one (600 games), after a farm of 1.14 million games. Learning from deeper searches 47.0 to 48.9 (800 games each).
- Published systems that made this work played hundreds to thousands of times more games: section 13. **Corrected on Dec 27:** I had taken that as "out of reach". It isn't: the twins' own log gives about 130 games a second on one core, learning included, so some 330 million games with this small network would take about a week on this machine, if four cores do four times one; and a larger network can be rented (section 13, first row). My tests here stopped at 0.5 million games and say nothing about 50 million.

## 7. A better judge of positions
The judge is the network that says who is winning.
- Lab, both sides looking one turn ahead, 200 games: finishing each position 32 times with quick moves beats the network's judgement, 58.0 ± 5.2. On new seeds **54.5 ± 6.4** (200 games); both together 56.2 ± 4.1.
- The same against our full search (1,600 steps), 200 games: **37.0 ± 5.5**. Finishing games can't replace the search; only a network taught from finished games could use this.
- On record: Tyranitar v1.10 taught its judge from 600,000 quick games. Its typical error on openings fell from 12.5 to 10.7 points, and it beat v1.9 53.1 ± 2.4 in Showdown. Against other engines nothing was shown (-0.8 ± 5.5, -0.6 ± 6.0, +1.5 ± 4.1). Its predecessor's judge gained +6.2 ± 5.9 against Salamence v1.0.
- On record: Salamence's larger networks and averaged networks gained nothing.

## 8. Mixing, and noticing that we are being read
- On record (simulator, open sheets, exact copy): the exploiter scores 57.5 ± 1.9 against the likeliest move and 51.4 ± 1.9 against the full mix. The full mix costs 6 to 9 points against engines and 2.6 on Metagross's mixed panel, nearly all of it against older engines (human-like players: 0.3, not shown). Six middle settings were tried and none is free.
- On record: drawing only for the Pokémon that protects: 54.7 ± 2.7, against 58.1 on the same games. A true 54.7% would pass the test of bar 2 about one time in twenty. Its cost was not measured.
- Lab, 600 games, open sheets, exact copy: drawing whenever the likeliest move is a Protect (29% of turns), the exploiter scores **56.2 ± 3.2**, against 59.2 ± 3.3 on the same games: -3.0 ± 3.9. Cost against Salamence v1.1: 49.7 ± 3.4, -0.8 ± 4.4. On the line of its rule and not shown. The exploiter was not tuned against this way of drawing.
- **Noticing it** (lab, 120 games of being read): a player sees almost the same as in an ordinary match (-0.0226 against -0.0264 a turn, spread 0.10). With 1 false alarm in 100 it takes more than 200 games. Dropped by its rule.

## 9. Memory
- Every shown gain is over **the same engine without memory**: Metagross +7.7 [+2.7, +12.6] and +10.2 [+5.5, +14.9] in fast games (half a second a move), Salamence v1.2 in its matches. **At full time Metagross's gain isn't shown**: against Dragonite v1.8, 2 s a move, +1.1 [-4.4, +6.7] over 263 shared pairs (branch nice-allen-92zq92, commit ecbd267bf). I had left that out until Dec 27. No further memory feature has shown a gain in games on top of an engine's existing memory.
- What v1.4 added: memory shared by all our bots, +0.7 ± 0.5 points a preview on ladder replays, or +1.4 ± 0.6 together with a model of ladder players' picks. Both are our own network's estimate, not games. Dragonite v1.9 has the shared memory too (+1.0 [+0.3, +1.6] by the same kind of estimate). In the final test memories start empty, so sharing can't move bars 1 to 4.
- What it learned from its own first turns: in Dragonite since v1.6 and Tyranitar since v1.5 (+1.0 [+0.3, +1.7] a game on replays), not in Salamence, where it is untested.
- In the final test a 50-pair memory meets an earlier opponent team in 31 to 36% of games.

## 10. Team preview and best of three
- On record: told the opponent's exact plan, 57.8 ± 3.3. The first guess at their four and leads (one of 90) is right 22 to 30% of the time against regulars and about 5% against strangers.
- Lab, told the plan by a predictor right one time in four: 46.2 ± 3.6, so trusting it costs. Closed. Limit: against a twin our own guess is already right 67% of the time, so this says little about strangers.
- Preview that learns from our own results: Salamence has done it since v1.2, and its own share was never measured. Tyranitar, together with their leads, -0.8 ± 5.1.
- Best of three on record: Dragonite v1.8 beat v1.7 in 65.5% [60.3, 70.6] of 330 sets with memory inside the set and two other changes; v1.9 beat v1.8 in 54.4 ± 3.9% of 480 sets, its lead in the third games. The memory's own share is estimated at +1.72 ± 1.69 points a preview against people.
- Games 2 and 3 against game 1: Dragonite v1.8 rose in two of five matches (+6.1 ± 4.4, +4.1 ± 4.0; the others +2.2, +1.4, 0.0). No other engine did. Metagross's memory inside a set, in games: 49.6 ± 2.2. Salamence has one; settings tuned for it are untested.

## 11. Moves never considered, endgames, deeper search
- Their real choice always on our list (lab, against a twin): 50.2 ± 3.2. Closed there, but against a twin only 4% of their choices are missing from our list; it is 14% against Salamence and 21 to 38% against human-like bots.
- On record: longer lists for both sides at 1,600 steps 48.3%, against 49.5% on the same games (600); longer lists for theirs at full time -3.2 [-9.3, +2.8].
- Lists twice as long for both sides (lab): -1.5 ± 4.5 against Salamence v1.1 and **-3.7 ± 2.7** against the model of ladder players, although their real move was then missing half as often (18.5% of turns, not 37.8%). Closed.
- 1,600 steps against 100 (lab, 200 games): 61.5 ± 5.9. Beyond our real thinking time no gain is shown: Salamence at 2 s against 0.5 s 50.9 ± 4.2; Metagross at 5 s against Salamence at 2 s 45.0 [40.9, 49.1], against 49.2 at 2 s each.
- 1,600 steps only in endgames of five Pokémon or fewer (lab): 54.0 ± 3.2, but we already search that deep. Whether 12,800 helps there is still to be played. On record Dragonite's exact endgames are worth about 1 point against people and were level between engines (296-304).

## 12. Teams, human data, hardware
- **Teams and spreads:** the new Team S over the old one +5.9 ± 3.1 in simulation, tuned spreads +3.5 to +4.4, all with Dragonite as the pilot. With this bot as the pilot: untested. On the ladder tuned spreads are likely but not shown (+55 ± 67 rating points), and the new team was only tried together with Dragonite v1.9 (+145 ± 136). Both sides share teams in bars 1 to 5, so this can't move them.
- **More human data:** our engines already learn from 18,423 public best-of-three replays of this regulation and from 14,178 ladder games, mostly against bots. No larger ready-made set was found.
- **Hardware:** no gain is shown from longer thinking, so machines a few times faster would shorten the tests (about 265 games an hour on 4 cores) and little else. Enough hardware to train hundreds of times more could change section 6.

## 13. Published work

| Work | What it says | What it means here |
|---|---|---|
| A hobby bot for our own game (Smogon forum, Oct 2026; self-reported, read through a web reader) | 8.7 million weights, about 330 million games by results alone, 48 hours on one graphics card (RTX 5090), then a look one turn ahead: first place on its ladder at 1857, another regulation | **added on Dec 27, missing before:** learning from results at that size costs about $67 of rented time if it works the first time. It has never met our engines, so its strength against them is unknown |
| Poker (Libratus, Pluribus) | near-equilibrium play, then solving again during the hand; exploitation was left out | our searches already do the second part; from general knowledge, not re-read |
| Diplomacy (Cicero) | planning kept close to a model of how people play | Salamence's ladder model is this idea; from general knowledge, not re-read |
| Stratego (2511.07312) | strong play from 163 million games, 3,072 GPU-hours | 340 times the games I tried here; about $9,000 of rented time today |
| Fog-of-war chess, Obscuro (2506.01242) | its evaluation mattered most, limited mixing second | points to the judge, section 7 |
| StarCraft (AlphaStar) | a league with exploiters, thousands of processor-years | out of reach; not tried here |
| VGC-Bench (2506.10326) | trained exploiters beat its agents nearly every time | trained Pokémon agents are easy to exploit |
| PokaiTrainer (2608.29197) | an attacker who sees everything wins 77.7% [72, 82] against likeliest-move play, 52.3% [46, 58] against a half-sharpened mix and 49.6% [44, 56] against its full mix (256 games each) | the same direction as our 57.5 and 51.4. **Corrected on Dec 27:** I had called the half-sharpened one "a mixed player" |
