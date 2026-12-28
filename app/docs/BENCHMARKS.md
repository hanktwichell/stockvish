# Stockvish benchmark log

How often does Stockvish pick what strong players actually clicked? Run it with:

```bash
npm run benchmark -- --format gen9championsvgc2026regmc --replays 12 --quality fast
```

Add `--side both` to score both players instead of only the winner. To try weights without editing code, set `VGC_TUNE`, e.g. `VGC_TUNE='{"stallFactor":1}' npm run benchmark`. The tunable weights live in `src/engine/tuning.ts`.

## Method

`scripts/benchmark.ts` does the following:

1. Downloads the highest-rated public replays for the format and caches them in `cache/replays/`.
2. For every turn, from the winner's side, rebuilds the board under **closed team sheets**, the same way the replay import does. Sets are inferred from what the game revealed plus usage stats.
3. Runs the move search and finds where the play actually made ranks among the engine's plays.

Turns where a Pokémon didn't get to act (fainted first, flinched, slept) are skipped, because the log doesn't show its choice.

| Metric | Meaning |
|---|---|
| Top-1 | The whole turn (both Pokémon's actions, targets, Mega/Tera) is the engine's #1 play. |
| Top-3 | ...is in the engine's top 3. |
| Considered | ...is anywhere in the engine's evaluated candidates. If not, screening dropped it. |
| Per-Pokémon | Each Pokémon's action matches the engine's #1 play for that Pokémon. |
| Regret | Position points the engine thinks the played move gave up versus its #1, when it ranked the played move. |

How to read these numbers:

- They aren't accuracy. A top player's click isn't always right, and doubles turns are mixed strategies: two plays can both be correct.
- Agreement trending up across many positions still means the engine reasons more like strong players.
- The sample is small (about 90 positions), so treat differences of a few points as noise.

## Results

All runs: Reg M-C, the 12 top-rated replays as of December 2026 (ladder ratings about 1850–1960), winner's side, `fast` search, 89 positions.

| Version | Change | Top-1 | Top-3 | Considered | Per-Pokémon | Regret |
|---|---|---|---|---|---|---|
| v0 | Baseline | 7.9% | 20.2% | 60.7% | 28.4% | 2.28 |
| v1 | Screening covers every individual option (switches were being cut). A Pokémon that just Protected is worth ×0.96, since its next Protect will likely fail. | 14.6% | 25.8% | 61.8% | 35.2% | 2.55 |
| v2 | Mega Floette maps back to Floette-Eternal (it had no usage data). Replay matching is forme-aware. | 16.9% | 32.6% | 74.2% | 38.1% | 2.22 |
| v3 | Screening also tests our options against the opponent's 3 strongest screened replies, not only the heuristic player's guesses. Searches take 2.4 s → 2.9 s. | 18.0% | 34.8% | 74.2% | 37.5% | 1.60 |
| v4 | **Second-turn lookahead** for the top 4 plays against the likeliest 4 replies (blend 0.85), and **common random numbers** in the matrix and lookahead. Searches take about 3.5 s. | 23.6% | 33.7% | 74.2% | 44.9% | n/a* |
| v5 | The benchmarked side's "brought" 4 come from the whole game, so a switch to a Pokémon that hadn't appeared yet is possible (a correctness fix found by the game review). Searches take about 4.9 s here, with the test suite running alongside. | 22.5% | 37.1% | 74.2% | 43.2% | n/a* |
| v6 | When the opponent's likely replies are fewer than the lookahead's column budget, the spare budget goes to extra seeds per cell (up to 4). Same cost, less noise. | 22.5% | 37.1% | 74.2% | 43.8% | n/a* |
| v7 | **30-game set** (228 positions, frozen) and a **deterministic engine**: the damage cache key covers all state that changes damage, and the cache is cleared per task. Not comparable with the rows above (different set). | 20.2% | 39.5% | 77.2% | 40.9% | n/a* |

\* Regret isn't comparable once the lookahead is on. Refined plays are scored two turns deep and the rest one turn deep, so the gap between them mixes scales. Use the game review's regret, which evaluates the played move the same way as the best.

Lookahead experiments, with v3 as the starting point:

| Try | Top-1 | Top-3 | Per-Pokémon | Notes |
|---|---|---|---|---|
| Common random numbers only (lookahead off) | 16.9% | 34.8% | 36.4% | Neutral on its own. |
| Lookahead 0.6, independent seeds | 10.1% | 33.7% | 31.3% | Worse. Noise from independent damage rolls and crits per cell reordered close plays. |
| Lookahead 0.6 + common random numbers | 22.5% | 32.6% | 42.6% | The lookahead helps once noise is controlled. |
| Lookahead 0.4 + common random numbers | 22.5% | 38.2% | 41.5% | Best top-3. |
| **Lookahead 0.85 + common random numbers** | **23.6%** | 33.7% | **44.9%** | Shipped as v4. Best per-Pokémon agreement, which has twice the samples and is the steadiest metric. |

**From v7 on, results use the frozen 30-game set** (`cache/replays/set-<format>-30.json`, which includes the 12 games above) and a deterministic engine. Before that, the same build could differ by a position or two between runs, so differences under about 3 points were noise.

Sweep on the 30-game set (v7 baseline), one change at a time with `VGC_TUNE`:

| Try | Top-1 | Top-3 | Considered | Per-Pokémon | Verdict |
|---|---|---|---|---|---|
| v7 baseline | 20.2% | 39.5% | 77.2% | 40.9% | |
| 2 seeds per lookahead cell (`laSeeds 2`) | 19.3% | 38.2% | 77.2% | 38.1% | Rejected. Worse, and 25% slower. |
| 6 lookahead rows instead of 4 (`laRows 6`) | 18.9% | 39.0% | 77.2% | 38.1% | Rejected. Plays ranked 5th–6th after one turn get two-turn scores and leapfrog better plays. |
| Speed control worth twice as much (`speedCtl 0.12`) | 20.6% | 39.9% | 77.6% | 40.4% | Neutral overall, but it helps where it should: 8 of the 14 Tailwind / Trick Room turns rank better, several reaching #1. The engine's top play then uses speed control 23 times against the players' 14, so it overshoots elsewhere. |
| Tailwind scaled by the speed matchups it flips (`tailwindFlip 1, speedCtl 0.1`) | 20.2% | 40.4% | 77.6% | 40.2% | Neutral. |
| 6 more candidates per side (`kBonus 6`) | 20.2% | 38.2% | 80.7% | 41.1% | Neutral. More played turns get considered (+3.5), but they don't rank higher. |
| Lighter lookahead blend (`lookaheadWeight 0.6`) | 20.2% | 38.2% | 77.2% | 39.5% | Neutral to slightly worse. The blend weight isn't the bottleneck. |

The pattern: every change that leans harder on the lookahead (more seeds, more rows) lowers agreement, and a lighter blend doesn't help either. These knobs have reached a plateau within about a point. The defaults stay.

Where the misses are (v7, per Pokémon action):

| Action played | Times | Engine's top play had the same move |
|---|---|---|
| Attack or other move | 354 | 53% |
| Protect | 54 | 35% (engine's top plays Protect 48 times) |
| Switch | 30 | 27% (engine's top plays switch 39 times) |

The engine Protects and switches about as often as players do, but rarely on the same turn. Both are guessing games, where an equilibrium mixes, so a single top play can't match a player's pick most of the time. Raising agreement further probably needs information the search doesn't use yet: how this player, or top players in general, behave in similar spots (see the roadmap).

## Shared Reg M-D set (with the Engine)

`engine/bench/shared_regmd_30.txt`: the 30 top-rated Reg M-D Bo3 games (ratings 1473–1533) that the Engine project also uses. Winner's side, `fast` search, 188 positions (32 skipped because a Pokémon had no recorded action). The Engine's own scoring counts the same things (a whole turn agrees only when both Pokémon do), so the rows compare directly, apart from search time and threads.

| Engine | Sheets | Top-1 | Top-3 | Considered | Per-Pokémon | Search |
|---|---|---|---|---|---|---|
| Stockvish (TS) | closed | 20.7% | 42.0% | 80.9% | 42.7% | 5.5 s, 3 threads |
| Stockvish (TS) | open | 17.6% | 34.0% | 76.6% | 39.5% | 3.0 s, 3 threads |
| Engine (Rust), its numbers | open | 30.3% | 49.7% | — | 48.9% | 1.5 s, 4 threads |
| Engine (Rust) via our converter | open | 26.6% | 46.8% | (78.7%) | 50.0% | 1.5 s, 1 thread (WASM) |
| Engine (Rust) via our converter | closed | 29.3% | 49.5% | (78.7%) | 52.4% | 1.5 s, 1 thread (WASM) |

The last two rows run the Engine's WebAssembly build in Node (`--engine rust`, `scripts/rust-host.cjs`) on boards rebuilt by our replay reader and turned into a log by `positionLog`. This is exactly what the app does when you press Best move. Their "Considered" isn't comparable: the worker returns only the choices its search kept, not every legal one.

**A bug this set found: open team sheets have no spreads.** Showdown's `|showteam|` gives species, item, ability, moves and nature, but no EVs / SP. Until this run, every Bo3 sheet set was simulated with zero investment (Jolly Tyranitar at 89 Speed). That affected both sides in the benchmark, Bo3 game reviews, and the opponent in the Showdown player. Sheet sets now get the usage spread for their species (the Mega's entry when it holds its stone), preferring the sheet's nature (`SetFactory.likelySpread`). With the bug, the closed run scored 25.0 / 46.3 / 45.2 and the open run 16.0 / 37.2 / 39.2. The fix is right either way: zero-SP sets are simply wrong. The drop in the closed run is within this set's noise. At 188 positions one standard error is about 3 points, and the Engine's interval for its top-1 is 24–37%.

**Open sheets agree less than closed.** This was the opposite of what we expected. A second world for open sheets (`worldsOpen 2`, the same count closed sheets use) barely changed it: 19.9% vs 19.2% top-1 on the 151 positions both runs finished. So the gap isn't noise from a smaller search. The two modes are about even at top-1; the difference is in top-3 (43% vs 35% on those positions). Our reading: with exact opponent sets the search commits to sharp, exploitative plays, while averaging over plausible sets ranks robust plays higher, and players often pick those even with the sheet in hand. The next step is to try a "softened" open mode that blends the sheet sets with one usage-sampled world, and to look at why the Engine does better on open sheets.

**Why the Engine agrees more: a model of human play.** The Engine's search mixes a policy learned from human games (Reg M-A/M-B, so no leak) into both sides' play, with weight 0.9. Its per-turn rows (`engine/bench/results/shared_regmd_30_open_review.jsonl`) show the effect through `played_policy`, its search's final mix weight on the played choice:
- Where that weight is above 0.95 (25% of positions), its top choice is the played one 99% of the time.
- Everywhere else, its top-1 is about 4%, well below our 17–21%.

The field is the search's mix, not the human prior itself, but the prior drives many of those confident turns: turn-1 Fake Out and Tailwind, Mega Evolving and attacking rather than Mega + Protect, Rock Slide into Fake Out. Our search had no such prior. It plays the game-theory mix on position value and favours hedges (Protect on turn 1, attack into the slot that can't Protect).

**Same engine, two front ends.** The Rust engine on our converted positions picks the same top move as its own review in 49.7% of turns on open sheets and 44.3% on closed. (These numbers normalize formes; without that, Floette-Eternal/Floette and Ninetales-Alola/Ninetales count as false mismatches.) Our TS search matches its review in 18.9%. The Engine's own runs at different seeds agree 72–80%, and so do two of ours (78%, at 1.5 s and 6 s). So the difference is systematic, not noise, and the usual suspects aren't it:

| Variant (open sheets, 1.5 s unless noted) | Top-1 | Top-3 | Same best as its review |
|---|---|---|---|
| Our converter (the app) | 26.6% | 46.8% | 49.7% |
| 6 s instead of 1.5 s (about the samples of its 4 threads) | 27.7% | 45.2% | 49.7% |
| Teams without EVs, so it fills spreads itself | 23.9% | 42.6% | 42.2% |
| The replay's real log up to the turn instead of our synthetic one | 28.7% | 50.0% | 49.7% |

Our best guess is that its `review` op ranks every legal choice, while the `best` op the app uses reports only the choices its search kept. Top-1 through our converter is within noise of its own number, so the converter isn't losing what matters.

**Decision:** the app now uses the Rust engine for Best move and Team preview by default where it's available (Champions regulations, web build or with `engine/` built). Stockvish's TS search stays one click away. It's the "full analysis" view (worst case, opponent's likely plays, two-turn tags) and is still what game review and the Team Finder use.

### Human-play prior in the TS search

The Engine's worker now has a `policy` op: its human model's distribution over one side's joint choices, with no search. Stockvish's search can use it as a prior (`SearchOptions.prior`, `npm run benchmark -- --prior rust --prior-opp W --prior-self W`):
- **Opponent:** their mix becomes (1 − W) × equilibrium + W × the model, in the one-turn ranking, the second-turn lookahead and the playouts. The model's likeliest plays are always among their candidates.
- **Self:** our plays get W × 100 × p score points.

The two sides are mapped differently. Our side's choices are matched by Showdown choice string, because the sets are identical. The opponent's are matched by what they do in words ("Protect, High Horsepower 1"), because on closed sheets "move 3" can be a different move in the Engine's guess than in our sampled sets.

Shared set, open sheets, `fast`, winner's side:

| Prior (opp, self) | Top-1 | Top-3 | Per-Pokémon |
|---|---|---|---|
| none | 17.6% | 34.0% | 39.5% |
| 0, 0.3 | 17.6% | 37.8% | 40.9% |
| 0.5, 0.3 | 22.9% | 40.4% | 47.6% |
| 0.9, 0.3 | 22.3% | 43.1% | 47.8% |
| **0.7, 0** | 21.8% | 44.7% | 48.4% |
| 0.7, 1 | 21.3% | 43.6% | 46.8% |

The opponent prior does the work; the self bonus adds nothing, so it's off. Validated on the held-out set (`engine/bench/heldout_regmd_30.txt`, 165 positions), which wasn't used for tuning:

| Held-out | Top-1 | Top-3 | Per-Pokémon |
|---|---|---|---|
| no prior | 16.4% | 36.4% | 37.2% |
| prior 0.7, 0 | 19.4% | 37.0% | 40.7% |

Closed sheets, same weights (prior 0.7, 0), both sets:

| Closed sheets | Top-1 | Top-3 | Per-Pokémon |
|---|---|---|---|
| shared, no prior | 20.7% | 42.0% | 42.7% |
| shared, prior | 20.2% | 44.7% | 46.0% |
| held-out, no prior | 16.4% | 32.7% | 32.8% |
| held-out, prior | 20.0% | 39.4% | 37.5% |

Paired by position (same replay, turn and side), counting positions where only one of the two runs has the played choice in its top-1 or top-3:

| Run | Positions | Top-1 +/− | Top-3 +/− |
|---|---|---|---|
| shared, open (tuning set) | 188 | +20 / −12 | +29 / −9 |
| held-out, open | 165 | +15 / −10 | +18 / −17 |
| shared, closed | 188 | +15 / −16 | +20 / −15 |
| held-out, closed | 165 | +12 / −6 | +20 / −9 |
| **all four** | 706 | **+62 / −44** (p = 0.10) | **+87 / −50** (p = 0.002) |
| held-out only | 330 | +27 / −16 (p = 0.13) | +38 / −26 (p = 0.17) |

Seven of the eight comparisons favour the prior; shared closed top-1 is a wash. Top-3 and per-Pokémon gains are the steadier ones. On closed sheets the per-Pokémon match rises by 3–5 points. The prior costs no search time. So it's on in the app, open and closed, whenever the Engine build has the op (`engine/features.json`), and off otherwise.

Rejected experiments, on the same replay set:

| Try | Top-1 | Top-3 | Considered | Per-Pokémon | Regret | Verdict |
|---|---|---|---|---|---|---|
| v3 + 10 more candidates per side (`VGC_TUNE='{"kBonus":10}'`) | 15.7% | 33.7% | 77.5% | 36.4% | 2.04 | Rejected. More plays get considered, but agreement and regret get worse: the extra candidates mostly add noise to the one-turn evaluation. |

What we learned from v0:

- **Protect was overused.** The engine's top plays included Protect 31 times, against 17 Protects by the players.
  - Cause: with one turn of lookahead, nothing charged for having just Protected.
- **Switches were undercounted.** The engine's top plays had 7 switches, against the players' 12, and every played switch was "not considered".
  - Cause: the candidate list capped how many extra options screening could add, so switches were cut.
- **Benchmark bug: Floette-Eternal.** Usage stats file Mega Floette as `Floette-Mega`, whose `baseSpecies` is plain Floette, which isn't legal. Set inference therefore found no data for Floette-Eternal and gave it a generic set with no Floettite.
  - Fix: map Megas back through `battleOnly`.
  - Effect: this also fixed Floette in the Team Finder, closed-sheet inference and team preview.

Open questions for the next round:

- About a quarter of played turns are still never considered.
  - v3 widened the opponent replies used in screening, and "considered" didn't move. So the limit is the candidate-list size (top `k` plus one per individual option), not which replies we screen against.
  - A larger `k` (rejected above) raised "considered" but lowered agreement. The bottleneck is now the evaluation, not candidate generation.
- The remaining misses involve no impossible moves: every played move was in the inferred set. They are:
  - a switch paired with a specific partner move
  - setup and status moves whose payoff comes after this turn (Psych Up, Coil, Swords Dance, Tailwind, Sleep Powder)

  Both point at the one-turn horizon. v4 addressed this with the second-turn lookahead. In the lookahead runs, support plays (Follow Me, Helping Hand) started to match.
- Setup and support moves (Calm Mind, Coil, Psych Up, Helping Hand, Follow Me) are underrated. That fits a one-turn horizon: their payoff comes later.

## Thinking time

What does more time buy? `npx tsx scripts/think-time.ts` asked Dragonite about 12 positions from Reg M-C replays (open sheets, one thread, turns 1 to 5) again and again with different seeds.

| Way | Win chance varies by | Same play twice | Value given up |
|---|---|---|---|
| One search of 0.5 s | ±2.7 points | 60% | 0.78 |
| One search of 1.5 s | ±2.6 | 67% | 0.71 |
| One search of 4 s | ±2.8 | 66% | 0.55 |
| One search of 10 s | ±2.7 | 72% | 0.66 |
| One search of 30 s | ±3.2 | 83% | 0.30 |
| Two of 2 s, averaged | ±2.0 | 72% | 0.56 |
| **Five of 2 s, averaged** | **±1.2** | 72% | 0.49 |

"Varies by" is the standard deviation of the shown win chance between repeats. "Value given up" is how far the recommended play is below the best one, by the mean of the 10 s and 30 s searches (which flatters those two rows).

- **A longer search doesn't make the win chance steadier. Averaging short ones does.** So Best move averages looks of 2 s, which also lets it show an answer from the start.
- The engine does a fixed amount of work before it looks at the clock, 0.5 to 1.4 s here, so the 0.5 s row really took about 0.7 s.
- The recommended play changes little with time: even the shortest search gives up less than a point. With 12 positions the differences in the last two columns are within chance, except perhaps from the shortest to the longest.
- In real play the Engine project found no gain from more time either (6 s against 2 s: -0.5 ±0.8 points a move).

## Salamence in the browser

Salamence beats Dragonite on open sheets natively. Does it still, as WebAssembly on one thread, and should the app ask it for the best move? Its network is written for processor instructions a browser doesn't offer, so it loses more speed there than Dragonite does.

500 games with both engines as WebAssembly in one simulator, 0.5 s a move each, 100 tournament teams, December 25, 2026. Each pair of games has the same teams, fours and leads with the sides swapped. Dragonite had the app's settings, Salamence v1.2 its own.

| | Score | 95% margin | Time a turn |
|---|---|---|---|
| **Salamence against Dragonite** | **63.8%** | ±3.5 | 0.57 s and 0.59 s |

- **It beats Dragonite in the browser too.** Both engines saw both teams whole here, stat points and the back two included, which a player doesn't. In Showdown matches with real open sheets, on native builds, Salamence v1.1 scored 55.8% ± 2.5 against Dragonite v1.8 ([versus/](../../versus/README.md)): expect an edge of that size, not of 14 points. On closed sheets the two are level there.
- **But not against people, so Dragonite stays the default.** From the Engine project's log (`engine/docs/ENGINE.md`, December 25):
  - On 1,064 turns of people's open-sheet games, each choice played on from what the other side really did, Salamence's gave up 1.9 ± 0.8 points of win chance a move against Dragonite's by one judge and 1.5 ± 1.0 by the other, which is Salamence's own policy.
  - In best-of-three sets on Showdown's ladder with open sheets, Dragonite v1.8 won 65.6% ± 4.7 of its games and Salamence v1.0 59.1% ± 4.9, against opponents rated about alike.
  - Dragonite plays to people's habits. Another engine doesn't have them.
- **One slow instruction.** `mul_add` in the network's attention step is a library call in WebAssembly. Plain arithmetic instead gave 1.54 times the simulations in the same time (6 replay positions, 2 s each).
- **Averaging looks of 2 s suits it too** (`think-time.ts`, 10 positions): five averaged give up 0.68 points and vary by ±1.5, one search of 10 s gives up 0.77 and varies by ±3.4. Only the 0.5 s look the page starts with is much worse (2.5), and it counts for little in the average.
- A first look at a position takes Salamence 0.2 to 0.7 s, about 2,000 simulations. Its simulations count for more than Dragonite's: each ends in its network's judgement.

## The meta forecast, blind

Built on 28 Scarlet/Violet majors, frozen in a public commit, run once on the 16 Champions majors ([META.md](META.md)).

| Average over 16 majors | Forecast | Three weeks online | Last major | Last three | Best possible |
|---|---|---|---|---|---|
| Team slots right | **88.6%** | 87.0% | 80.4% | 79.8% | 94.8% |

The fifth of the field rated best before each event won 55.6% of its matches, the worst 42.2%. Players near its ten best teams won 53.7%, near the last top 8 52.9%: no clear difference.

## What predicts real results?

**The question.** The finder ranks teams, so its score should agree with how teams really do. The Teams project's event files hold every player's six and record for 11 online Reg M-D tournaments (1,641 entries, 9,042 match results) and 22 Reg M-C ones (4,043 entries, 23,726). Sets aren't in them, so each Pokémon got its common set, as in the finder. Every distinct team played a field of 60 of them, or 24 in Reg M-C (`scripts/finder-vs-tournaments.ts` and `.py`; the default field is 30).

**What each score adds** in Reg M-D, as the gain in log-likelihood on players left out of the fit, allowing for the event:

| Score | Gain | Effect per standard deviation |
|---|---|---|
| Tyranitar's quick games (240 a team) | +22.1 | +0.17 (0.12 to 0.22) |
| The Rust engine's human-like player (180 a team) | +4.6 | +0.07 (0.02 to 0.12) |
| Popularity of its Pokémon | +8.5 | +0.10 (0.06 to 0.17) |
| Ratings of its Pokémon from the records | +26 | |
| Quick games and ratings | +33 | |
| Quick games, ratings and pairs of Pokémon | +13 to +24 | |

- Next to the quick games, the human-like player adds nothing measurable (+0.02, -0.03 to +0.07).
- **Ratings carry over.** Reg M-C's ratings alone, with the games, gave +28 in Reg M-D; Reg M-D's own gave +31 to +33. Starting from Reg M-C's gave +36.
- **They hold over time.** Ratings from events before 13 December improved predictions for the five events after it (+7.6).
- **They stop counting at the top.** Counting a team's ratings only up to the best tenth of real teams did as well or better: +43.8 against +41.6 in Reg M-C, +32.5 against +32.4 in Reg M-D.
- **Weights that work in both:** with 0.8 for the win rate and 0.7 for the ratings, the gain is within 2 points of the best tried in each. Reg M-D alone would have trusted the games twice as much.

**In plain numbers:** share of matches won by real teams, sorted by this score (players left out of the fit; the average is under 50% because players who drop out leave on a loss):

| | Worst tenth | 10-25% | 25-50% | 50-75% | 75-90% | Best tenth |
|---|---|---|---|---|---|---|
| Reg M-D (average 47.5%) | 37.7% | 44.8% | 46.2% | 47.9% | 52.8% | **54.1%** |
| Reg M-C (average 48.5%) | 39.8% | 45.5% | 47.8% | 51.7% | 49.9% | **51.2%** |

It's best at telling bad teams from good ones. Among good teams, it says little: the player decides.

**On the ladder,** the same quick games also beat the app's own simulator at predicting this repo's 4,971 Reg M-D games (977 matchups; gain on opponents left out of the fit, per 1,000 games):

| Games per matchup | Gain |
|---|---|
| The app's own simulator, 16 | +2.3 |
| The Rust engine's human-like player, about 24 | +1.2 |
| Quick games, any four brought: 16 / 64 | +3.4 / +4.2 |
| Quick games, brings learned from 64 more: 100 | **+5.9** |
| The same with a wider-looking pilot: 80 | +2.8 |

**The finder with both** (Reg M-D, first team of four searches each). All played the same 60 tournament teams, drawn from every entry:

| First team of | Quick games | Wider pilot | Human-like player | Its Pokémon's ratings | Expected in real matches |
|---|---|---|---|---|---|
| The oldest finder | 54.3% | 51.7% | 59.0% | -0.03 | 50.3% |
| The last one, Fast | 57.6% | 58.5% | 56.5% | +0.25 | 55.8% |
| The last one, Normal | 55.0% | 55.9% | 61.5% | +0.06 | 52.0% |
| Now, Fast | 61.8% | 61.9% | 59.3% | +0.27 | **57.0%** |
| Now, Normal | 62.3% | 63.5% | 59.2% | +0.27 | **57.2%** |

- "Expected" uses the weights above, and the finder now searches by that same score, so this isn't an independent test. The ratings also include every event so far. The human-like player is the only judge here that nothing was tuned on: it can't tell the new Normal from the last one (each team ±3).
- Quick games alone weren't enough. A version that searched only by them reached 66.5% in its own games and 56.3% with the human-like player.

## Sets: what people run, and what's better

**Real lists.** Online tournaments publish every player's full list: 1,322 from 10 Reg M-D events and 1,900 from 14 Reg M-C ones (`scripts/fetch-lists.ts`). Until then the app guessed Reg M-D sets from borrowed Reg M-C ladder stats, which was wrong wherever the regulation brought something new: 742 of 830 Rillaboom hold Assault Vest, and the app gave them Miracle Seed.

**Do lists guess ladder opponents better?** On 6,170 of this repo's Reg M-D ladder games (opponents rated 1300+, 21,274 opposing Pokémon), the average log-probability of what they showed:

| Guess from | Moves (39,467 shown) | Items (only ones that always show themselves) |
|---|---|---|
| Borrowed ladder stats | -0.367 | -0.971 |
| Lists, with borrowed stats counting as 5 teams (used) | **-0.314** | **-0.878** |
| Lists alone | | -0.868 |

Against opponents under 1300 the two are equal on moves (-0.341 and -0.345).

**Do sets decide matches?** 3,337 Reg M-D and 4,813 Reg M-C matches have both full lists. The gain in log-likelihood on players left out of the fit, with ratings for each Pokémon:

| Quick games played with | Reg M-D | Reg M-C |
|---|---|---|
| Everyone's most common sets | +13 to +16 | +11.0 |
| The players' real sets | **+21 to +24** | **+22.8** |

- A team whose own sets do better in the games than the usual ones also wins more: +0.145 log-odds per standard deviation in Reg M-D (0.044 to 0.257) and +0.106 in Reg M-C (0.045 to 0.183).
- Usual moves win more than the games say, by 0.05 to 0.11 per standard deviation. Good players' habits are part of that, so the finder counts about half of it.

**Tuning live doesn't work.** Set changes are worth 1 to 3 points, and telling them apart takes thousands of games each. Changes chosen by a live race for a finished team, then judged on new games against 100 real lists:

| Method | Time per team | Gain per team |
|---|---|---|
| Race over 16 games per opponent, then a check | 2-3 s | +0.1 |
| Race over 30 games per opponent, then a check | 6-7 s | +1.3 |
| The first one again, on teams with measured sets | 2-3 s | -0.3 |

**Measuring ahead of time does** (`scripts/tune-sets.ts`): 380 versions of 70 Reg M-D Pokémon, 1.63 million games in 17 minutes. An average alternative loses 0.9 points to the most common set; their true spread is 1.6. Players choose well: for half the Pokémon, nothing beat the most common set. Reg M-C came out the same: 330 versions of 77 Pokémon, 0.9 points lost on average, a spread of 1.6. Among the clearest gains in Reg M-D:

| Pokémon | Change | Gain (95%) |
|---|---|---|
| Sinistcha | Sitrus Berry, Life Dew and Trick Room for Rocky Helmet, Protect and Strength Sap | +4.2 ±1.1 |
| Regidrago | Choice Scarf and Dragon Pulse for Life Orb and Protect | +2.7 ±1.1 |
| Indeedee-F | Sitrus Berry and Trick Room for Rocky Helmet and Protect | +2.2 ±1.0 |
| Milotic | Icy Wind for Coil | +2.1 ±0.9 |

**Does it hold with other players?** 28 teams the finder found, with everyone's most common sets and with tuned ones, against 60 real lists. Only the first kind of player was used to choose the sets:

| Played by | Most common sets | Tuned sets | Change |
|---|---|---|---|
| Quick pilots | 52.0% | 54.0% | +2.0 ±1.0 |
| Quick pilots that learn what to bring | 51.1% | 53.3% | +2.2 ±1.2 |
| A wider-looking pilot | 52.9% | 54.6% | +1.7 ±1.3 |
| Tyranitar's full pilot | 52.3% | 53.9% | +1.5 ±1.3 |
| The Rust engine's human-like player | 50.4% | 53.0% | **+2.6 ±1.2** |

**Tuned again on the lists of 23 December.** With 4,798 Reg M-D lists instead of 1,322: 705 versions of 121 Pokémon, 2.94 million games in 35 minutes. The average is the same 0.9 points lost and the spread is 2.0. For 46 Pokémon a version is clearly ahead of the most common set. Among the largest gains:

| Pokémon | Change | Gain (95%) |
|---|---|---|
| Snorlax | Double-Edge for Stockpile | +5.0 ±0.9 |
| Tatsugiri | Focus Sash and Protect for Choice Scarf and Icy Wind | +4.8 ±1.1 |
| Meowscarada | Low Kick and Triple Axel for Play Rough and U-turn | +3.9 ±1.1 |
| Armarouge | Focus Sash, Protect and Wide Guard for Weakness Policy, Aura Sphere and Endure | +3.6 ±1.1 |

These are gains over the most common sets. How the new versions compare with the old tuned ones is [below](#the-second-tuning-against-the-first).

**In real matches it can't be seen yet.** Among real teams the measured gains of their own sets only spread by 1.9 points, and 3,337 matches are too few for that: +1.25 log-odds per unit (-4.2 to +7.8), where the games would predict about 3.

## Tuning stat points

**The problem.** Team lists show natures but no stat points. The finder gave each set the usual ones for its nature, borrowed from the last regulation or made up to fit. Some were poor: Registeel with Iron Defense and Body Press had full Speed.

**The method** (`scripts/tune-spreads.ts`, `games/src/bin/spreads.rs`). [Tyranitar](../../tyranitar) tunes the points of one whole team in a minute; this tunes one set over up to 40 real teams that run the Pokémon, so the answer fits whatever team the finder builds. Versions play in blocks with the same opponent, picks and dice. What a point buys (knocking out in one hit, surviving two, outspeeding the field) is learned from the games and suggests the next spreads to try. The best one then plays the usual one in new games against new opponents.

**Tested on teams it hadn't seen.** Tuned on half the Reg M-D lists, 214 sets. Then 39 teams the finder found, with usual and with tuned points, met 60 lists from the other half:

| Changes used | Played by | Change in win rate |
|---|---|---|
| Every proposal | The Rust engine's human-like player | +0.2 ±0.6 |
| Any gain over 0.2 points | The same | +1.0 ±0.4 |
| Any gain over 0.2 points | The Rust engine's quick player | -0.4 ±1.6 |
| **Only gains of at least 1.5 times their error (what ships)** | The same human-like player | **+0.4 ±0.4** |
| **The same, only the 14 teams it changes** | Tyranitar's strongest player, 2,400 games a team | **+1.3 ±0.6** |

- **The looser rule looked better and wasn't.** Its extra changes mostly traded Speed for bulk. Those gained 0.6 ±0.2 with the human-like player, but only 0.1 ±0.6 with the strongest one: weaker simulated players let a slow, bulky Pokémon get away with more. So only the clear gains are used.
- The new games are needed: taking the search's favourite every time, whatever the check said, is the first row.
- The search promised 0.97 points a set on average and the new games gave 0.31 ±0.08. So a gain counts what the search said only as far as such promises held up.

**What ships.** The most used sets of each regulation, about 220, from all its lists:

| | Sets measured | Better points | Pokémon | Games | Time on 4 cores |
|---|---|---|---|---|---|
| Reg M-D, first tuning (replaced) | 220 | 68 | 36 | 7.1 million | 54 min |
| Reg M-D, lists of 23 December | 219 | 74 | 41 | 6.8 million | 46 min |
| Reg M-C | 220 | 33 | 23 | 6.6 million | 68 min |

Reg M-C has usage stats with real stat points, so its usual spreads are what people run, and its largest gain is 1.6 points. Reg M-D's are borrowed or made up, and its largest is 3.3.

The largest in Reg M-D (win rate in the games the Pokémon is brought to):

| Set | Usual | Tuned | Gain |
|---|---|---|---|
| Archaludon, Assault Vest, Electro Shot, Snarl | Modest 2 HP / 32 SpA / 32 Spe | Modest 31 HP / 1 Def / 13 SpA / 21 SpD | +3.3 ±0.8 |
| Mega Heatran, Heavy Slam | Quiet 32 HP / 32 SpA / 2 SpD | Modest 32 HP / 16 Def / 18 Spe | +3.2 ±0.8 |
| Regieleki, Magnet | Timid 2 HP / 32 SpA / 32 Spe | Modest 13 HP / 21 SpA / 32 SpD | +3.1 ±0.8 |
| Pelipper, Sitrus Berry, Wide Guard | Mild 2 HP / 32 SpA / 32 Spe | Calm 32 HP / 2 Def / 22 SpD / 10 Spe | +2.9 ±0.8 |
| Milotic, Sitrus Berry, Ice Beam, Muddy Water | Bold 32 HP / 11 Def / 19 SpD / 4 Spe | Modest 27 HP / 2 Def / 32 SpA / 5 Spe | +2.7 ±0.8 |

**What it doesn't show.** This is simulated play. The gain is about one win in a hundred games on the teams it changes, too small to see in real results. Even the strongest simulated player is weaker than a good human, so bulk may still be flattered a little.

### The second tuning against the first

The same teams (the finder's, and real ones with a newly covered Pokémon) with the best sets from the first tuning and from the second, against 80 real lists. ± is one standard error here, in points of win rate.

| Change | Human-like player | A strong player |
|---|---|---|
| First tuning's items and moves over the most common sets | | +0.9 ±0.3 (129 teams) |
| Second tuning's items and moves over the most common sets | | **+2.0 ±0.3** (129) |
| Second tuning's items and moves over the first's | | +1.1 ±0.3 (129) |
| New points on the new sets | +0.6 ±0.2 (178) | +1.2 ±0.3 (90) |
| **New sets and points over the old sets and points** | **+1.1 ±0.3** (178) | **+1.5 ±0.3** (178) |

- **The strong player** is Tyranitar's BEST pilot for the points on their own, and one as good at five times the speed for the rest (below).
- **Corrected on 23 December:** this table first said +0.2 ±0.3 for everything and -0.2 ±0.3 for items and moves with the strong player. Both were wrong. `tyranitar duel` compares stat points only and takes no items or moves from its second file. `games/src/bin/versions.rs` compares whole teams and is what to use for sets. Results for stat points alone, here and above, aren't affected.
- The 80 opponents are real lists that were also in the tuning data, so all of this may be slightly flattered.

### Letting a strong player pick the items and moves

**The quick player is weak.** It tunes the sets and plays the finder's games, and wins 23% against Tyranitar's BEST. How wide a pilot looks (single actions, joint actions, rounds of best answers to narrow them) and what that costs:

| Pilot | Against BEST | Games a second, 4 cores |
|---|---|---|
| Quick (4, 3, 1) | 22.7% ±1.3 | 2,420 |
| FULL (6, 6, 1) | 32.2% ±1.3 | 960 |
| WIDE (9, 10, 1) | 40.8% ±1.4 | 530 |
| **7, 10, 2** | 44.8% ±0.9 | 760 |
| **9, 16, 3** | 49.9% ±1.0 | 290 |
| BEST (7, 49, 0) | 50% | about 60 |

**It agrees with the quick one.** `scripts/check-sets.ts` had the 9, 16, 3 pilot play 404 of the quick player's favourites, 1.71 million games in 94 minutes. On average a set's gain with the strong player was the quick player's gain less 0.2 points: a slope of 1.00, with 0.95 points left over for each set. It kept the pick for 88 of 121 Pokémon.

**Its other 33 picks aren't better.** Whole teams with them against the same teams with the quick player's picks, played by the strong player:

| Teams | Change |
|---|---|
| The teams above, three runs that mostly share teams | -0.6 ±0.2, -0.4 ±0.2, -0.3 ±0.3 |
| 71 teams found with the quick picks, 71 found with the strong ones, 63 real ones | +0.1 ±0.2 |

The human-like player had them at +0.3 ±0.2. That's level at best, so **the app keeps the quick player's picks**. Its own measurements promised +0.3 on the first teams. Why that didn't show isn't known.

### A better player for the finder's last race

**The question.** The finder also ranks whole teams with the quick player. The 7, 10, 2 player is much better and takes five times as long in the finder. Where is it worth that?

**It knows more about real results.** How much better each player's games explain real tournament records than no games at all (log-likelihood, same teams and opponents):

| Player | Games alone | On top of the tournament ratings (+117.7 alone) |
|---|---|---|
| Quick (4, 3, 1) | +55 | +13.9 |
| 7, 10, 2 | +70 | +19.8 |
| 9, 16, 3 | +82 | +22.6 |

**But they mostly agree on teams.** The quick player's win rates correlate 0.97 with the 7, 10, 2 player's, once luck is taken out, and that one's about 1.0 with the 9, 16, 3 player's. The quick one misjudges a team by about 2 points. Below a few hundred games a team, luck is larger than that, so more games beat better games.

**Races replayed.** 540 teams played 3,200 quick games and 1,280 better ones each. 2,400 races of 24 were replayed from them, each team's worth judged by better-player games its race didn't use. "Alike" races only draw the 160 teams that looked best in other quick games. Points of win rate, ± one standard error over the repeats:

| Deep's last race | Best team, any teams | Top 3, any teams | Best team, alike | Top 3, alike | Shown win rate too high by |
|---|---|---|---|---|---|
| Quick player only (before) | 0 | 0 | 0 | 0 | 2.1 to 2.3 |
| Quick player, 40% more games | 0.0 | 0.0 | 0.0 | 0.0 | 2.1 to 2.3 |
| **Better player in the last two rounds** | **+0.4 ±0.1** | **+0.3 ±0.0** | **+0.2 ±0.1** | **+0.2 ±0.1** | **0.1** |

- The repeats share the same 540 teams and stored games, so the true errors are somewhat larger.
- More quick games add nothing at Deep: what's left is what the quick player misjudges.
- At Normal it gained nothing (best team -0.1 ±0.4, top 3 0.0 ±0.3, for 6 more seconds), so **only Deep uses it**. A whole Deep search took 88 s with it and 75 s without, on 4 cores.
- The two players' results are put together by how far each can be trusted (`combined` in `race.ts`).
- The gain is small. The clearer win is honesty: Deep's games no longer flatter its best team.

## Guessing a closed team's sets

**The idea.** A Pokémon's set depends on its team: Regidrago beside Dondozo isn't the Regidrago beside Charizard. The app counted every team the same. Now a team counts e^2.5 (about 12) times as much for each Pokémon more it shares with the one asked about (`src/data/teams.ts`). It guesses from 10,671 whole Reg M-D teams: 1,322 tournament lists and the Engine project's 9,349 open-sheet ladder teams, collected up to 20 December 08:38 (10,302 different; `scripts/fetch-teams.ts`).

**Against whole real teams.** 812 different teams from 900 public Bo3 battles played after that, 370 of them with six Pokémon no collected team has. Share guessed right from the six Pokémon alone:

| Guess | Moves | Item | Whole set | Nature |
|---|---|---|---|---|
| All teams: before | 78.5% | 64.4% | 37.2% | 58.9% |
| All teams: by team (used) | **85.7%** | **77.2%** | **53.8%** | **75.2%** |
| New sixes: before | 73.2% | 58.7% | 28.6% | 53.2% |
| New sixes: by team (used) | **78.0%** | **65.5%** | **35.7%** | **62.8%** |

With the lists of 23 December added (4,798 lists and the same ladder teams, 12,570 different), whole sets are right 54.7% of the time, moves 85.9% and items 77.4%.

It stays ahead once something was seen: with two moves and the item known, the whole set is right 77% of the time, 66% before (first 320 teams).

**Against our own ladder games.** The average log-probability of what opposing Pokémon showed on 21-22 December, every opposing team counted once (415 sixes, 1,859 moves and 681 items). The weights were chosen on 20 December's games:

| Guess from | Moves | Items | Moves, new sixes | Items, new sixes |
|---|---|---|---|---|
| Lists and borrowed stats (before) | -0.489 | -1.023 | -0.536 | -1.112 |
| The Engine's `data/usage.json` | -0.508 | -0.978 | -0.563 | -1.043 |
| Lists and ladder teams, all counted the same | -0.434 | -0.974 | -0.480 | -1.036 |
| **Lists and ladder teams, by shared Pokémon (used)** | **-0.373** | **-0.786** | **-0.451** | **-0.940** |

- The gain over before is 0.110 for moves (95%: 0.082 to 0.140) and 0.237 for items (0.179 to 0.297), leaving out whole teams at random. It's 0.115 and 0.244 against opponents rated 1300+.
- So the Engine's usage file alone is no better than what the app had: a little better for items, worse for moves. The ladder teams it was made from are what helps, and knowing the teammates helps most.
- What the opponent's *other* Pokémon showed adds nothing worth having once the six are known (+0.01 for items, none for moves).

**With the Rust engine.** Its `best` op fills unseen sets by itself. The app now gives it four drawn teams as open sheets instead, a quarter of the time each, and averages the answers. Three checks:

| Check | Its own guesses | Four drawn teams | Difference (95%) |
|---|---|---|---|
| Points given up a move, 191 positions from those battles | 1.80 | **1.08** | 0.73 fewer (0.15 to 1.41) |
| The two played against each other, 414 games | 46.9% | **53.1%** | 53.1% is 49.3 to 57.2 |
| Whole-turn agreement with the winners, 391 positions | **15.3%** | 14.3% | 1.0 less (1.5 more to 3.7 less) |

- *Points given up* asks the same engine, knowing the real sets and which four came and with four times as long, what the chosen play was worth. Knowing the open sheet gives up 1.32, so drawn teams do about as well as the sheet. Teams drawn the old way gave up 1.41.
- *The games* are Showdown's own simulator: closed sheets, 0.4 s a move, real teams from those battles, each matchup played from both sides, with the same team preview for both. No illegal choices. It was ahead 56.7% after 194 games and the planned number was played anyway: a small gain is likely, not certain.
- *Agreement* is level within the noise. Most of these players are rated under 1450, and closed guesses always agreed a little more with people than open sheets do.

## Team preview: which four to bring

**Four drawn teams don't help the engine's preview.** Giving `best` drawn teams as open sheets paid off for moves (above), so the same was tried at preview. 226 previews from public Reg M-D games played after 20 December, closed sheets. Each pick is judged by [Tyranitar](../../tyranitar)'s quick games with both real teams, against the 30 picks people are likeliest to make with the other one:

| Preview | Judged win rate | Against the engine's own (95%) |
|---|---|---|
| The engine's own guess (before) | 58.5% | |
| One likeliest team | 58.1% | 0.4 less (2.3 less to 1.5 more) |
| Two drawn teams, half the time each | 59.2% | 0.7 more (1.1 less to 2.4 more) |
| Four drawn teams, four times the time | 59.4% | 0.9 more (1.0 less to 2.8 more) |
| One likeliest team, four times the time | 58.9% | 0.4 more (1.3 less to 2.1 more) |
| The real open sheet | 58.8% | 0.3 more (1.6 less to 2.4 more) |

Even the real sheet gains nothing, so unknown sets aren't what holds it back. It fills a table of 90 × 90 pairings with one short playout each, and that is too noisy to tell good picks from fair ones.

**Quick games do.** The app now races all 90 ways to bring and lead over the same quick games (same dice, same opposing four), and the better ones play on: 90 plans × 8 games, 40 × 16, 16 × 32, 6 × 80. The opposing four are drawn from the Engine's model of how people pick. On closed sheets 16 drawn teams take turns.

| Check | Engine's preview | Quick games | Difference (95%) |
|---|---|---|---|
| Showdown games, only the preview differs, 480 games | 41.9% | **58.1%** | 58.1% is 54.2 to 62.3 |
| Judged by quick games, 48 previews | 60.3% | **72.2%** | 11.9 more (8.9 to 15.4) |

- *The Showdown games* are the check that counts. Dragonite plays both sides (0.15 s a move, open sheets once the battle starts), 240 matchups of real teams, each played with the quick-games preview on one side and then on the other. The number of games was fixed beforehand. Two of the 240 matchups had choices refused (14 in all); without them it's 58.2%.
- *The second row flatters the quick games*, since the same simulator picks and judges. It was used to choose the settings: half as many games did as well as the full number (72.2% and 71.8%), three times as many hardly better (72.5%). Drawn teams did no better than one likeliest team (72.0%); the real sheet did (75.5%). Without the model of how people pick, 68.7%.
- People's own picks judged 13 points below the quick games' in the 45 of these where all four were seen.

**Do quick games know who wins?** 893 public battles, with the four that were really brought and led. Quick games for a player's pick against the other side's likely ones, against how often that player won:

| Quick games say | 22% | 36% | 45% | 55% | 65% | 79% |
|---|---|---|---|---|---|---|
| Really won | 36% | 39% | 42% | 46% | 56% | 64% |
| Times seen | 171 | 201 | 279 | 360 | 341 | 434 |

They get the order right and overstate the size. So the win chance the app shows is their log-odds times 0.44 (0.28 to 0.60).

**The opponent's likely picks** now come from the same model of human play instead of a second search. In 236 previews the real lead was in its first three 32.6% of the time, against 20.3% for the search (12.3 more, 4.7 to 19.9), and it was the first 13.6% against 10.6% (within the noise).

## What earlier games say

**The question.** You meet the same team again, most often in game 2 of a best-of-three. How much does the last game tell you about what they bring now? Measured on 900 public Reg M-D best-of-three battles played after 20 December: 1,785 previews, 452 of them with an earlier game of the same set on record.

| | Same lead again | Same four again | Exactly the same |
|---|---|---|---|
| After they won | **46%** | **57%** | **41%** |
| After they lost | 19% | 30% | 18% |
| By chance | 7% | 7% | 1% |

The model's likeliest lead is right 14% of the time, so the last game says more than the model does.

**Predicting the next pick.** Average log-probability of what they really did (nearer 0 is better), fitted on four fifths of the players and tested on the rest:

| | Previews | Lead: model | Lead: with earlier games | Whole pick: model | Whole pick: with earlier games | First guess at the lead |
|---|---|---|---|---|---|---|
| Later games of a set | 452 | -2.640 | **-2.239** | -4.338 | **-3.499** | 14% to **35%** |
| Same player and team, other opponents | 454 | -2.615 | **-2.456** | -4.276 | **-4.005** | 15% to 22% |
| Same six, another player | 593 | -2.661 | **-2.549** | -4.384 | **-4.256** | 14% to 17% |

- Any lead at random is -2.708, so the model alone knows little. Flattening it (to the power 0.6) brings all 1,785 from -2.640 to -2.604.
- The weights come from this fit: 1.5 for a game they won, 0.32 for one they lost, 0.05 to 0.16 for the rest, against 1 for the model. Half the weight goes to the exact same pick, 0.3 to the same four and 0.2 to the same lead. Without the part for the exact pick, whole picks score -3.714.
- Multiplying the model's odds instead of adding shares did worse (-2.418 against -2.389 for leads, in the first version of the fit).

**Does it win more?** All 320 later games where both earlier and present picks were seen in full. The quick-games preview picks for the other player, once without the earlier games and once with them. Each pick then plays 1,000 fresh quick games against the four that really came:

| | Previews | Without | With earlier games | Difference (95%) |
|---|---|---|---|---|
| All | 320 | 66.8% | **69.9%** | **3.1 more** (0.5 to 5.9) |
| After they won | 161 | 65.0% | **71.3%** | **6.3 more** (2.7 to 10.1) |
| After they lost | 159 | 68.7% | 68.5% | 0.1 less (3.9 less to 3.9 more) |

- So the gain is after a game they won, which is also when you need it. After one they lost, it changes nothing: the better prediction doesn't turn into wins there.
- Quick games overstate an edge (see above), so expect a bit less than half of this in real battles.
- The weights were fitted on these battles too, though they're only a handful of numbers and the predictions above were checked on players left out.

**Should you change your own pick?** The same battles don't say. How often a player won the next game:

| | Kept the same lead | Changed the lead |
|---|---|---|
| After winning the last one | 47% ±11 (86 games) | 50% ±10 (102) |
| After losing it | 56% ±16 (36) | 51% ±8 (152) |

So the preview shows your last pick's win chance beside the others and gives no rule about it.

## Team Finder: does it find strong teams?

*These are the measurements behind the finder before it used quick games and tournament records ([above](#what-predicts-real-results)).*

**The test.** Each version's first team plays 180 simulated games: two against each of 90 real opposing teams from the repo's Reg M-D ladder log (rated 1300+), which the finder never sees. Every team gets the same opponents and seeds. Four searches per version, so each average rests on 720 games (`scripts/finder-find.ts`, then `scripts/finder-judge.ts`).

| First team of | Win rate on unseen ladder teams | What the finder said | The four searches |
|---|---|---|---|
| Before, Normal | 49.6% | 59.9% | 44, 55, 49, 50 |
| Now, Normal | **65.4%** | 65.8% | 63, 66, 63, 69 |
| Now, Fast | **60.2%** | 62.1% | 59, 66, 62, 54 |
| The "before" teams with the best swap from Test my team | **60.5%** | 58.5% | 58, 56, 67, 61 |

**Why the old finder did so badly.** It searched by a fast score (damage and speed table plus composition bonuses) and let games choose among the last dozen. A wide field was played out: 55 teams from the search and 60 drawn from usage, 96 games each.
- Searched teams averaged 49.1% and topped out at 60%. Drawn teams averaged 50.9%, with the best at 75%.
- The fast score's correlation with win rate was -0.17 among the searched teams and -0.02 among the drawn ones. The bring-and-lead model managed 0.53 and 0.03.
- With the new method, leaving out the searched teams did no harm: 66.0% without them, 61.5% with 4 of the 32 starters from the search.
- "Dragonite" and "Metagross" also came with their usual Mega Stones without counting as Megas, so some teams held four.

**Do the simulated games mean anything on the real ladder?** 4,971 rated Reg M-D ladder games by this repo's engine, 12 of our teams against 479 opposing teams, with guessed sets for the opponents and 16 simulated games per matchup (`scripts/finder-vs-ladder.ts` and `.py`). Change in the log-odds of winning per standard deviation, allowing for our team, the engine version and the rating difference:

| Estimate of the matchup | Effect | 95% range |
|---|---|---|
| Simulated games | +0.14 | above 0 |
| Bring-and-lead model | +0.11 | above 0 |
| Both together | +0.17 | 0.11 to 0.25 |
| The old fast score | +0.06 | includes 0 |
| Popularity of the opposing Pokémon | -0.13 (popular ones are harder) | below 0 |

So the games carry real information, but not much per matchup: they're a guide to what to try, not a ladder forecast. This compares matchups of a bot's teams, not teams in people's hands. On opponents held out of the fit, the games helped most, and adding the model or popularity on top gained nothing.

**Time now** (4 cores, Reg M-D): Fast 9.9 s and Normal 22 s in the browser build, 11-14 s and 26-30 s on the local server.

**Time then** (4 cores, Reg M-D, one run each). In the browser build: Fast 13 s, Normal 25 s. On the local server: Fast 11-14 s, Normal 28-38 s over four runs, down from 71-81 s (two searches side by side) with half the games. The games themselves are 1.8 times as fast (`src/ps-fast.ts`), and the bring-and-lead model went from 3.7 to 1.1 ms per matchup. The first release missed `ps-fast.ts` in the browser build, where Normal took 67 s.

## Team Finder ranking

How often does the finder's #1 deserve it? Four searches at Normal were recorded with 32 games for every finalist against every metagame team (`scripts/finder-games.ts`, 4,600 to 7,200 games each). Ways of spending fewer games were then replayed on those tables (`scripts/finder-ranking.ts`), 400 times each. **Loss** is how many points of win rate the chosen #1 gives up against the truly best finalist.

| Search | Finalists | Even split, 4 each | Race 1+1+2+4 | Race 1+2+4+8 | Even split, 8 each |
|---|---|---|---|---|---|
| Reg M-C | 9 | 1.5 (576 games) | 0.7 (448) | 0.1 (752) | 0.3 (1,152) |
| Reg M-D | 14 | 2.1 (896) | 1.8 (592) | 1.5 (960) | 1.6 (1,792) |
| Reg M-C, Farigiraf + Torkoal fixed | 14 | 3.1 (896) | 2.7 (592) | 2.0 (960) | 2.4 (1,792) |
| SV Reg I | 7 | 0.9 (672) | 0.7 (552) | 0.5 (936) | 0.7 (1,344) |

- These races were used for a short while. The finder now improves its teams in generations before a shorter last race (next section).
- "Truth" is the finder's own simulated games, so this measures how well it ranks by its own yardstick, not how the teams do against people.
- **Single matchups:** a win rate from one game is off by 39 points on average, and by 23 with the matchup model counted as two games (Reg I table; the model alone is off by 31).
- **Time** (4 cores, Reg M-C, one run each): Find best teams went from 13 s to 10 s at Fast and from 36 s to 21 s at Normal, with 2 to 3 times the games. The top team's margin at Normal went from about ±12 points to ±5.
- The tables were recorded just before the finder stopped counting sun and rain setters as each other's weather core, so today's finalists differ a little.

## Watching: what the messages are worth

How far off the Watch tab's bar is, with and without reading what the game writes. 62 positions from turn 3 on, from simulated games between random usual teams played by the quick policy. The right answer is the bar with open sheets and every message read. The other rows misread 2% of the letters and miss 5% of the messages. Dragonite, 0.35 s a side.

| What the bar knows | Off by, on average | More than 10 points off | Wrong side ahead |
|---|---|---|---|
| Everything, judged twice | 0.3 ±0.1 | 0% | 0% |
| Open sheets, no messages | 8.4 ±2.6 | 13% | 11% |
| **Open sheets, with messages** | **0.5 ±0.1** | 0% | 0% |
| Closed sheets, no messages | 15.5 ±2.9 | 40% | 19% |
| **Closed sheets, with messages** | **9.0 ±1.4** | 35% | 10% |

What's left on closed sheets is the sets nobody has seen yet. Weather and terrain were left out of every row, so this is only about the messages.

The tracker itself, over whole simulated games (`test/watch-text.ts`):

| | Stat changes right | Used-up items right | Turns counted right |
|---|---|---|---|
| English, read exactly | 302 of 302 | 353 of 353 | 101 of 101 |
| English, 2% of letters misread, 6% of messages missed, closed sheets | 256 of 260 | 297 of 297 | 84 of 84 |
| The same without messages | 216 of 293 | 311 of 335 | 83 of 96 |
| Eight other languages, 1% of letters misread | 427 of 435 | 531 of 531 | 154 of 154 |

The messages in this test are made from the same text files the reader uses, so it can't show a wording those files have wrong. The real pictures in [DESIGN.md](DESIGN.md#watching-a-match) check that for English, Japanese and Korean.

The story of a turn, checked against what the simulated players were told to do:

| | Plays right | Plays known | Targets right | Targets known | Faints explained |
|---|---|---|---|---|---|
| 60 games, read exactly | 1,259 of 1,259 | 1,259 of 1,407 | 498 of 499 | 499 of 780 | 278 of 296 |
| 40 games with misreads, closed sheets | 872 of 872 | 872 of 1,011 | 350 of 351 | 351 of 495 | 168 of 190 |

A play stays unknown mostly because the Pokémon fainted before it moved.

## Marks: do they mean anything?

The marks (Brilliant to Blunder) go by how much win chance a play gives up. To see whether that's real, 778 decisions from 60 top-rated open-sheet games were judged by Dragonite for 1 second each. 421 could be marked; in 191 not all of the play was seen, and 166 had no value (see below).

| Points given up | The player went on to win |
|---|---|
| 0 to 0.1 | 66% |
| 0.1 to 3 | 64% |
| 3 to 7 | 51% |
| 7 to 15 | 45% |
| 15 to 25 | 32% |
| more than 25 | 39% |

A straight-line fit that also knows how good the position was says a play that costs 10 points goes with winning about 8.5 points less often. Plays of one game share its result, so this is less sure than the counts suggest, and the larger sample below says less: about 3 points.

| Mark | Share | Went on to win |
|---|---|---|
| Brilliant | 2.1% | 3 of 9, too few to say |
| Great | 7.8% | 67% |
| Best | 32.5% | 70% |
| Good | 14.3% | 55% |
| Book | 2.6% | too few to say |
| not marked | 12.4% | 56% |
| Miss | 5.5% | 35% |
| Mistake | 9.3% | 38% |
| Blunder | 13.5% | 35% |

Both sides choose at once, so a daring read that the engine calls a gamble counts as a Mistake or Blunder even when it works. The limits for Brilliant and Great (3% and 10%) were picked for how rare those marks should be, not fitted to results.

From a video a target is often unknown, so the same 421 plays were marked again with part of them hidden:

| Targets known | Plays marked | Same mark as with the full play |
|---|---|---|
| all | 99% | 100% |
| 64%, as a video tells them | 86% | 99.5% |
| none | 61% | 98.8% |

### The plays the search leaves out

Of the 587 plays fully seen in those 60 games, 166 had no value. Asking Dragonite about the play by name, and two repairs in the app, left 1:

| Why it had no value | Plays |
|---|---|
| Only one Pokémon left: the engine writes "move 4", the app looked for "move 4, pass" | 58 |
| The target switched out in that turn, so no play fitted the one that was hit; or the search left the play out | 77 |
| Nobody Mega Evolved though somebody could, which the search leaves out | 30 |
| An effect the app can't rebuild | 1 |

**Are the new costs as real as the old ones?** In the 60 games players won 67% after the new plays that cost 7 points or more, where the engine expected 47%, which looked bad. So it was tried on 1,306 plays from 575 other public open-sheet games of all ratings (0.4 s each). How much less often a player won for each 10 points a play gave up, at the same position value (95% range):

| Plays | Number | Won less often by |
|---|---|---|
| No Mega Evolution though possible | 352 | 3.4 points (-1.2 to 7.4) |
| A second Protect in a row | 137 | 2.5 points (-3.3 to 7.0) |
| Other plays | 817 | 2.5 points (-0.7 to 5.8) |
| All | 1,306 | 2.8 points (-0.1 to 5.0) |

- The left-out plays' costs mean as much as any other's, so they're marked by the same limits. The 60 games were chance: many of those plays were the same opening in the same matchup.
- Costs do go with losing, but by less than their size, and here only just beyond luck. A short search adds noise to them, which makes the link look weaker than it is. The Engine project found about 56% of the size over 983 games.
- With them, the marks over all 586 plays: Brilliant 1.7%, Great 7.0%, Best 35.3%, Good 13.3%, Book 3.6%, none 10.4%, Miss 4.6%, Mistake 11.9%, Blunder 12.1%.
- Usually not Mega Evolving costs next to nothing: half of these plays were within 0.2 points of the same play with it.

## Fair play

How strong are the best people, how do engines differ from them, and how often is the check on the Fair Play tab wrong? December 2026; the method is in [DESIGN.md](DESIGN.md#fair-play). It follows Ken Regan's for chess ([ChessBase](https://en.chessbase.com/post/prof-regan-s-statistical-system), [his 2022 talk](https://cse.buffalo.edu/faculty/regan/Talks/CrossLabsOct2022.pdf)).

**In short:** somebody who plays Stockvish's own move every turn stands out after one to three matches. Help on only the big decisions takes longer: noticed about 1 time in 4 after three matches, 6 in 10 after eight. Another engine is harder to see. Most bots written by others play about as well as people do and go unnoticed. One match proves nothing, and most flags would still be on honest players.

```bash
npx tsx scripts/fairplay/extract.ts tour 0/1 --regs regmd,regmc --games 400   # also: bots, ladder, external, closed
npx tsx scripts/fairplay/play.ts --matches 60 --share 1                       # somebody following Stockvish, whole matches; also --share .5
npx tsx scripts/fairplay/extract.ts sim 0/1
python3 scripts/fairplay/people.py && npx tsx scripts/fairplay/advice.ts 0/1 --games 230 --ms 1500
python3 scripts/fairplay/study.py            # --write makes the file the app reads
```

**Data:** 700 best-of-three games with open sheets. 400 are from tournaments (the best finishers' games first), 80 from the top of the ladder, and 220 are our three engines' ladder games. To those come games of nine bots we didn't write, best-rated people's games with closed sheets, and simulated matches of somebody following Stockvish. Together 13,079 clear turns. The judge is Dragonite, with two looks at every position and a value for every legal play. The raw logs hold names, so they stay out of the repository.

### How good is the best human play?

Points of win chance given up a turn against the judge's best, while the game was open (5% to 97%). ± is a 95% interval, drawing whole people.

| Who | Turns | Given up a turn | Engine's pick | In its top 3 | Gave up 15+ |
|---|---|---|---|---|---|
| Finished 1st to 4th | 793 | 8.7 ±1.0 | 23% | 40% | 22% |
| Finished 5th to 16th | 1,158 | 8.2 ±0.7 | 22% | 38% | 19% |
| Finished 17th to 48th | 936 | 9.3 ±0.7 | 18% | 38% | 23% |
| Finished below 48th | 677 | 9.5 ±0.9 | 19% | 33% | 24% |
| Top of the ladder | 615 | 8.1 ±0.9 | 22% | 38% | 20% |
| Dragonite | 269 | 4.5 ±0.8 | 34% | 57% | 9% |
| Tyranitar | 265 | 6.8 ±1.1 | 26% | 48% | 17% |
| Salamence | 389 | 7.6 ±0.9 | 23% | 40% | 18% |
| Bots we didn't write, open sheets | 1,761 | 8.1 ±0.6 | 24% | 43% | 19% |
| The best of them (closed sheets) | 202 | 5.5 ±1.2 | 31% | 46% | 10% |
| Following Stockvish every turn (simulated) | 346 | 0.7 ±0.3 | 64% | 86% | 0% |

- **The cutting edge is about 8 points a turn.** Between the players with 25 or more open turns the true spread is about ±0.6 points once luck is taken out, so 1 in 100 would truly give up about 7.4.
- Finishing higher goes with giving up less, but only by about a point, within the error.
- Winners gave up 8.0 and losers 9.7. The third game is played worse (10.2 against 8.6 in the first two); that could be nerves, or closer games.
- **These numbers favour engines.** The judge is a Dragonite build, so Dragonite's own row is a best case. Even it "gives up" 4.5, because a doubles turn is a guessing game: a good player mixes several plays, and one turn's click is only one of them. So 8 isn't 8 points of mistakes.

### False alarms

Every score here comes from a model and thresholds made without that person.

| Group | n | Over 1.64 (should be 5%) | Over 2.33 (should be 1%) |
|---|---|---|---|
| People, all their games | 249 | 6.0% (3.7–9.7) | 2.4% (1.1–5.2) |
| Single matches | 418 | 5.3% (3.5–7.8) | 1.7% (0.8–3.4) |
| ... finished in the top 16 | 185 | 6.5% (3.7–11.0) | 0.5% (0.1–3.0) |
| ... mostly won | 226 | 6.6% (4.1–10.7) | 1.8% (0.7–4.5) |
| ... top of the ladder | 78 | 7.7% (3.6–15.8) | 5.1% (2.0–12.5) |

- Winning, or finishing high, doesn't set it off by more than luck explains. The top of the ladder is over the promise (4 of 78 matches), but with so few that may be luck too.
- Over all of a person's games 6 of 249 passed 2.33, more than the 2 or 3 the curve promises. So the app never says "1 in N" with a rarer N than was seen among these people: a score of 2.33 reads "1 in about 36", not "1 in 100". The highest were 4.25, 3.88, 3.34 and 3.16: the score has a longer upper tail than the curve, since rare engine-like plays count for much and human ones for little. So the page calls nothing "very unusual" by the curve alone; it says when somebody scored over everyone tested.
- **Looking again after every match adds up.** These rates are for one look. Whoever checks the same player after each new match has to allow for that. The Fair Play service does (`fairplay/src/looks.ts`): in its simulation of 3,000 honest accounts, looked at after each of 20 matches, 6.3% reach 2.33 at least once, and 1.0% after the correction. The simulated turns have the longer upper tail people's really have, but whole records don't quite, so this isn't a measured rate.
- We can't know that none of them had help. If some did, the true false alarm rate is lower.

### What it notices

Share over 2.33 after so many matches (about 9 to 14 clear turns each). Each engine and bot was scored with an engine model that had never seen it, and each simulated match with one that hadn't seen that match.

| | 1 | 2 | 3 | 5 | 8 | 12 | 20 |
|---|---|---|---|---|---|---|---|
| Follows Stockvish every turn (simulated) | 76% | 98% | over 99% | over 99% | over 99% | over 99% | over 99% |
| Dragonite on its own | 0% | 7% | 13% | 28% | 47% | 66% | 86% |
| Tyranitar on its own | 3% | 9% | 16% | 26% | 36% | 48% | 67% |
| Salamence on its own | 3% | 6% | 6% | 7% | 8% | 10% | 14% |
| Bots we didn't write, average of seven | 1% | 3% | 4% | 5% | 6% | 7% | 8% |

- **Following Stockvish is the best case, by some way.**
  - *Every turn:* 59 whole matches in Showdown's simulator (`play.ts`). One side plays Dragonite's advice after 1.5 seconds, knowing its own points as a real user would; the other draws from the model of human play. Only then is the match judged from its log, like anybody's. The advice was the judge's first choice 64% of the time.
  - *Some turns:* the next section. Advice put into every turn of tournament games gives 63%, 93% and 99% after one, two and three matches, so the two methods agree.
  - The live Dragonite bots made the judge's first choice only 34% of the time: they play six styles on purpose, some of them older versions.
- **If 1 player in 100 had help,** a flag would be right about 1 time in 4 after one match of following Stockvish, 3 in 10 after two or three, and 1 in 7 after 12 matches with another engine. That's why the page calls a flag a reason to look at more matches, never proof. Regan too treats the score as one tier of evidence.
- The table draws matches from different people, so it doesn't show how much one person's or one engine's matches have in common. With 29 to 31 matches an engine, the right-hand columns are rough.

### Who asks only on the big decisions

Nobody careful would copy every turn. So 230 tournament games (2,271 clear turns) were given Dragonite's advice, 1.5 seconds a turn, and somebody following it only now and then. When they ask goes by what the advice itself says, never by the judge's values. "Gained" is points of win chance a game, by the judge.

| Asks | Turns changed | Gained | 1 | 2 | 3 | 5 | 8 | 12 | 20 |
|---|---|---|---|---|---|---|---|---|---|
| Every turn | 81% | 39.6 | 63% | 93% | 99% | over 99% | over 99% | over 99% | over 99% |
| Half the turns, any | 39% | 18.9 | 15% | 29% | 42% | 64% | 84% | 95% | 99% |
| The hardest half (where people usually lose most) | 40% | 28.2 | 34% | 63% | 81% | 96% | over 99% | over 99% | over 99% |
| A quarter, any | 19% | 9.2 | 5% | 7% | 10% | 15% | 21% | 29% | 41% |
| **The hardest quarter** | 19% | 16.1 | **11%** | **18%** | **26%** | **42%** | **61%** | **78%** | **94%** |
| The hardest tenth | 7% | 6.5 | 3% | 5% | 7% | 10% | 13% | 16% | 20% |
| While the game is close (35–65%) | 27% | 15.6 | 10% | 20% | 28% | 42% | 60% | 76% | 92% |
| Always looks, follows only to stop slips of 5+ | 48% | 36.9 | 45% | 77% | 93% | over 99% | over 99% | over 99% | over 99% |
| ... slips of 10+ | 33% | 31.6 | 24% | 50% | 71% | 93% | 99% | over 99% | over 99% |
| ... slips of 15+ | 21% | 24.7 | 12% | 21% | 33% | 56% | 80% | 93% | 99% |
| ... slips of 25+ | 8% | 12.4 | 3% | 5% | 7% | 9% | 13% | 17% | 24% |
| Only the biggest slip of each game | 18% | 17.5 | 5% | 11% | 16% | 27% | 43% | 59% | 80% |

- **Asking well is worth more and shows more.** The hardest quarter gains nearly twice as much as any quarter, and is noticed about three times as often after eight matches.
- **What stays out of reach:** stopping only the worst blunders. That changes 1 turn in 12, brings about 30% of the full gain, and rarely shows even after 20 matches.
- Gains are the judge's, and the advice comes from the same engine, so they flatter the help.

**A score for part-time help.** The score used to ask "engine or person?" for every turn, so each human move spoke against help. Now it asks "a person, or a person who asks an engine on a quarter of their turns?": an engine's play counts for much, a human one against for little. And a turn counts more (0.4 to 1.6 times) where people typically give up more by the judge's values, whatever was played.

| Over 2.33 after | Old score: 3 / 8 / 12 | New score: 3 / 8 / 12 | New score, 90 games not used to choose it (old) |
|---|---|---|---|
| The hardest quarter | 15 / 36 / 49% | 26 / 61 / 78% | 23 / 51 / 66% (13 / 26 / 35%) |
| Slips of 15+ | 27 / 73 / 89% | 33 / 80 / 93% | 23 / 58 / 75% (17 / 45 / 61%) |
| The biggest slip of each game | 12 / 32 / 45% | 16 / 43 / 59% | 6 / 15 / 22% (5 / 11 / 16%) |
| Every turn | over 99% | over 99% | 98% and over 99% (97% and over 99%) |
| Single matches of honest people | 1.2% | 1.7% | |
| People, all their games | 2.0% | 2.4% | |

- Twelve versions were compared (asking on every turn, half, a quarter or a tenth; turns weighed equally, by the square root of what's at stake, or in proportion), all at the same false alarm rate. This one gained the most without losing much elsewhere. Tyranitar on its own is the exception: 58% to 48% after 12 matches.
- **How far people differ in style is set with caution.** Few of them have a long record here, so the best guess (none at all) could flag honest people who play a lot. The study takes the largest spread that fits nearly as well (one standard error up). That costs some detection after 12 matches or more.

### Bots we didn't write

Public ladder games of nine bots, named here only by letter, by points given up a turn. None was scored by a model that had seen it. A and F play single games with closed sheets, so their columns count games and they were never trained on.

| Bot | Rated about | Given up a turn | After 1 | 5 | 12 | 20 |
|---|---|---|---|---|---|---|
| A (closed sheets) | 1755 | 5.5 ±1.2 | 20% | 56% | 85% | 96% |
| B | 1388 | 6.9 ±1.3 | 5% | 16% | 24% | 31% |
| C | 1154 | 6.9 ±1.2 | 0% | 0% | 0% | 0% |
| D | 1218 | 7.1 ±1.8 | 0% | 5% | 6% | 6% |
| E | 1306 | 7.2 ±1.4 | 0% | 0% | 0% | 0% |
| F (closed sheets) | 1672 | 7.3 ±2.8 | 0% | 6% | 8% | 10% |
| G | 1234 | 8.3 ±1.2 | 0% | 5% | 6% | 7% |
| I | 1580 | 8.9 ±1.4 | 4% | 7% | 10% | 12% |
| J | 1187 | 10.5 ±1.4 | 0% | 0% | 0% | 0% |

- **Only the strongest stands out.** The others give up as much as strong people do, so the check has little to go on. An eighth open-sheet bot, H, had too few turns to score by itself.
- The figure for A flatters the check: with closed sheets honest people are flagged too often as well (below).

**What the engine model learns from.** Five mixes, each judged on engines, bots and matches it hadn't seen. Share over 2.33, measured before the score for part-time help, so compare the rows with each other and not with the tables above:

| Learns from | Following, after 1 / 2 | Dragonite, 12 | Tyranitar, 12 | A, 12 | False, one match |
|---|---|---|---|---|---|
| Our three engines (the first version) | 19% / 63% | 49% | 34% | 64% | 0.5% |
| Followers only | 95% / 100% | 10% | 24% | 33% | 2.4% |
| Our engines and followers | 75% / 98% | 51% | 65% | 52% | 1.2% |
| ... and every outside bot, each as an engine | 55% / 90% | 85% | 23% | 71% | 0.5% |
| **... and the outside bots together as one engine** | **74% / 98%** | **56%** | **54%** | **56%** | **1.2%** |

- **The gain comes from the followers, not from the outside bots.** Counted as one engine they change little, up or down. Counted one by one they help with the strongest engines, but a quarter of the followers noticed in one match are lost, and somebody copying an engine's advice is the case the check is for. Hence the last row.
- **What it cost:** Salamence went from 13% to 2% after 12 matches, F from 21% to 12%, B from 20% to 11%, A from 64% to 56%. Single matches of honest people pass 2.33 1.2% of the time instead of 0.5%, about what the threshold promises. The score for part-time help brings Salamence back to 10%.
- Learning from outside bots didn't help to notice other weak ones it hadn't seen. They have no style in common.
- A model for each known bot, to notice it under a new name, worked for some (Dragonite 90%, one outside bot 67% after 12) and failed for most. Not built in.

**Closed sheets stay unchecked.** Of 46 best-rated people 15% pass 1.64 and 6.5% pass 2.33: the judge has to guess the sets, and the error looks like engine play.

### What didn't help

| Try | Result |
|---|---|
| Leaving out what kind of play it is (switch, Protect, Mega Evolution, leaving a Choice lock) | Fewer Dragonite and more Salamence noticed (after 12 matches 14%, 37% and 24%), so no better on the whole. Some of what those facts catch may be the engines' own teams, not engines as such. |
| Letting the weights change late in a game, or with a near-certain play | The human model is too sure of itself there: plays it gives 78% happen 55% of the time. Ten ways to allow for that raised its fit to unseen people by 0.03 bits a turn at most, and changed detection by no more than chance. Left out. |
| Turn times | Not used. A log shows only the slower player's time, and a cheat can wait. |

People's extra spread over the model is 1.3 times a turn and 1.8 times a match: a player's plan and team pull all their turns the same way. More games of one player average luck out, but not that.

### The positions, checked

The first draft of the study looked much better: some of the evidence was rebuilt positions that were wrong. An audit of 33,356 positions from replays found the state one turn late, the last move wrong, and sleep counts, hazards, Commander, swapped items and fallen Megas lost. The app now hands the engine the game's own log. On 29,672 positions, plays that couldn't be matched fell from 584 to 353 (255 of those are Ditto), and turns with one legal choice from 376 to 173 (real locks). Best move, reviews and Watch use the same code and gain from it.

### What people do that engines don't

From the tournament logs, against our three engines' ladder games. Each engine plays with about one team, so read these as leads.

- **Resetting a Choice item is real.** Locked in, players switch out 25% (top 4) to 43% of the time (5th to 16th), against about 16% for the same Pokémon without a lock. In 43% of those switches the Pokémon came back and used another move. The judge puts the best switch 6.7 points below the best play that stays in, on average. Both models know the play, so it isn't held against anyone.
- **Protect twice in a row:** people 5–7% of the time, Tyranitar 25%, Salamence 24%, Dragonite never.
- **Mega Evolution on turn 1 when it leads:** people 62%, our engines 68–97%.
- **After a loss** people bring the same four 34–47% of the time, engines 68–76%.
- The winner of game 1 wins the match 83% of the time.

### What a match gives away about stat points

Open sheets hide the points. `spread-evidence.ts` works them out from how much hits took and who moved first. On 240 matches of bots whose real spreads we know, the error in stat points, against guessing by usage:

| After | Speed | HP | Attacking stat | Defense | Sp. Def |
|---|---|---|---|---|---|
| 1 game | 7.5 → 6.6 | 8.4 → 6.7 | 5.9 → 4.0 | 3.2 → 2.5 | 2.8 → 2.2 |
| 2 games | 7.4 → 5.8 | 8.3 → 6.0 | 5.9 → 3.2 | 3.3 → 2.2 | 2.9 → 2.1 |
| 3 games | 7.6 → 5.8 | 8.3 → 6.1 | 6.0 → 2.5 | 3.3 → 2.2 | 3.2 → 2.0 |

Those bots play only four teams. On 149 other matches with unknown spreads, earlier games also predicted later hits and turn orders better than usage did.

People don't give up less as a match goes on, though (8.6, 8.6, 10.2), so whatever they learn doesn't show here.

### Stat points in the Battle Assistant

The same reader shows the opponent's points over a best-of-three. On 282 matches of bots whose points we know, seen from the other chair, for each Pokémon that had taken part in a hit or an order:

| | Points off, the spread in the middle | Ranges that hold the real number |
|---|---|---|
| Before the match (the usual spread) | 21.0 | 96% |
| After 1 game | 19.0 | 92% |
| After 2 games | 17.7 | 90% |
| After 3 games | 16.7 | 88% |

Points off are added up over HP, the attacking stat, both defences and Speed, out of 66 a Pokémon has. By stat, the ranges hold for HP and Speed 80 to 85% of the time, for the others 94 to 98%. The player's own points weren't known here. With them, as in the app, hits should tell more; that isn't measured.

### What the engine does with them

Do best moves get better when the engine knows this? On positions from matches of bots whose points we know, it chose a play in the same time with the usual points (as before), one likely spread, three, or the true ones. Dragonite and Salamence, both told the true points and given longer, then said what each play gives up. Points of win chance a move, against the usual points; less is better:

| Games 2 and 3 | Positions | One spread | Three spreads | The true points |
|---|---|---|---|---|
| Dragonite | 366 | -0.20 ±0.23 | **-0.33 ±0.24** | -0.31 ±0.23 |
| Salamence | 345 | +0.13 ±0.50 | -0.34 ±0.40 | -0.31 ±0.47 |
| Both | 711 | -0.04 ±0.29 | **-0.33 ±0.23** | -0.31 ±0.27 |

- **A small gain, about a third of a point a move in the later games.** Three spreads did as well as the true points, so there's no more to win here. For scale, Dragonite gives up about 1.2 a move by these judges.
- **In game 1 nothing changes** (three spreads: +0.15 ±0.34 for Dragonite, +0.04 ±0.72 for Salamence), as little is known by then.
- **Three rather than one.** One spread, the middle one, was no better than the usual points for Salamence. Two or all of them did about as well as three in the first run.
- **Take the size with care.** These are two runs added up (1.4 and 4 seconds of thought an option), which was decided after seeing both. Neither shows it alone: the second gave -0.20 ±0.30 for Dragonite and -0.41 ±0.70 for Salamence. The bots played only three different teams, one of which runs nearly the usual points, and the judges are the engines themselves.
- **Team preview didn't gain.** Over 105 matchups the first pick with three spreads won 0.04 ±0.91 points more quick games against the true team than with the usual points; with the true points 0.87 ±0.87.

### Stat points off a watched match

Can the Watch tab learn the points from the screens alone? Real matches of bots were shown to it as a video would: HP only when players choose, and the game's lines in between. The comparison is the full battle log, which has the HP after every hit.

**What it reads.** 169 matches, 410 games, 3,262 turns:

| | Full log | Screens and lines |
|---|---|---|
| Hits | 5,908 | 2,941 (50%) |
| Turn orders | 4,496 | 3,326 (74%) |

Of the hits, 526 are pairs on the same Pokémon in one turn, of which the screen only gives the sum. Before those were read it was 41%. The largest group left out now is attacks whose target isn't clear.

**What it knows from that.** Stat points off per Pokémon, the spread in the middle, with neither side's points known:

| After | Usual points | Screens, single hits only | Screens, pairs too | Full log |
|---|---|---|---|---|
| 1 game | 19.3 | 19.6 | 19.6 | 18.7 |
| 2 games | 19.5 | 19.3 | **18.7** | 17.3 |
| 3 games | 19.5 | 18.7 | **18.1** | 16.7 |

The pairs bring it 0.53 ±0.35 points closer after two games and 0.60 ±0.51 after three (95%, on the same matches), and nothing measurable after one. After three games the screens now give half of what the full log does; it was under a third.

**The ranges on the page.** On 255 matches, 94% of all ranges held the real number, and 87% of those the page lists because the match has narrowed them (3,401 of 3,924): HP 77%, Speed 86%, Attack 93%, Defense 89%, Sp. Atk 93% and Sp. Def 94%.

**What the bar gains.** Measured before pairs were read, and not again since: they should add less than this test can tell apart. 364 positions from 202 matches, Dragonite at 0.9 seconds a side. Only one team's points are known to us, so only that team's were learned, and the other kept the usual ones throughout. Points of win chance off the bar that knows the real ones (the mean of two runs):

| | Positions | Usual points | Learned from earlier games | Learned up to this turn |
|---|---|---|---|---|
| All | 364 | 2.95 | 2.41 | **2.40** |
| Game 1 | 168 | 3.06 | 2.77 | 2.66 |
| Game 2 | 149 | 2.84 | 2.13 | 2.20 |
| Game 3 | 47 | 2.90 | 1.99 | 2.12 |

- **A small, real gain:** 0.55 ±0.34 points over all. Most of it comes after game 1.
- **About 1.5 of what's left is the engine's own noise:** two runs with the real points differ by 1.8.
- **The bar doesn't jump more for it.** From one turn to the next, its move was 3.0 points off the true one, against 3.5 with the usual points. So it learns within a game too, not only between games.
- **Every line was read here.** On a real stream some are missed. With one line in twelve missing, simulated matches gave about as many facts (371 against 499), and none was impossible with the real points.
- **A trap we fell into:** 76 opponents' teams were on file without stat points, and a first run took the zeros for real ones. It put the bar 13 points off. Those teams aren't used any more, and no other table here used them.

### Scarlet and Violet

Dragonite can't play them, so the built-in search was the judge (`scripts/fairplay/older.ts`), and Reg M-D games were measured the same way to compare. This judge sees fewer plays and another scale, so don't compare these with the table above.

| Who | Open turns | Given up a turn | Engine's pick |
|---|---|---|---|
| People, Scarlet/Violet Reg I | 344 | 4.5 ±0.9 | 26% |
| People, Champions Reg M-D | 94 | 2.7 ±0.9 | 20% |
| Engines, Champions Reg M-D | 237 | 2.4 ±0.6 | 32% |

- These are the best rated open-sheet games: 40 matches of Reg I, 11 of Reg M-D, and 49 engine games.
- Reg I players give up more by this judge. That needn't mean they played worse: one turn can decide more in a format with restricted Pokémon, and the search may understand it less well. No engine's games in Reg I were there to compare with.
- This judge hardly tells people from engines even in Reg M-D (2.7 against 2.4), so it couldn't carry a check. The tab doesn't cover these regulations.
- All 40 of the Reg G replays had closed sheets.

### Limits

- Most bots we didn't write go unnoticed, and so would somebody getting help from one of them. A strong engine we haven't seen may look different again.
- Nobody known to have had help is in the data. "A person following Stockvish" is simulated, whether they ask on every turn or a few.
- Reg M-C and M-D only. Of M-B there were 27 people's ladder games and no engine's.
- Only 75 turns are from after the human model was trained (23 December), too few to say whether it knows the older games better than it should. It predicts them about as well (0.63 ±0.34 bits a turn over an even guess, against 0.65 before).

## Play: how strong the bots are

4,219 closed-sheet Reg M-D games between the bots and against Dragonite 1.0, 1.3, 1.5 and 1.9, whose published Elo is taken as exact (`scripts/rate-bots.ts`).

| Bot | Elo |
|---|---|
| Tunde | 654 ±80 |
| Pip | 793 ±77 |
| Wen | 972 ±74 |
| Stig | 1067 ±73 |
| Tilda | 1124 ±75 |
| Priya | 1137 ±75 |
| Nilo | 1164 ±74 |
| Zuri | 1189 ±74 |
| Nanda | 1243 ±74 |
| Rafa | 1262 ±73 |
| Marisol | 1284 ±71 |
| Zdenka | 1377 ±80 |
| Dario | 1381 ±62 |
| Minh | 1430 ±89 |
| Bao | 1472 ±86 |
| Jun | 1509 ±84 |
| Tomasz | 1523 ±84 |
| Solveig | 1552 ±81 |
| Morwenna | 1568 ±82 |
| Sigrun | 1592 ±79 |
| Adaeze | 1689 ±77 |
| Ekow | 1728 ±78 |
| Ilse | 1754 ±80 |
| Amaru | 1808 ±78 |

Neighbours on this list can be in either order. In a browser Salamence and Metagross look at about a quarter and a fifth as many positions as their native programs, so they should play below their published Elo there.
