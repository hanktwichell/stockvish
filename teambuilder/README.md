# stockvish: team builder

Team-building engine for **Pokémon Champions VGC — Regulation M-D** (doubles, level 50, Stat Points, Megas).

**The teams are in [`docs/TEAMS.md`](docs/TEAMS.md)** (ranked, with game plans and key calcs). The importable pastes are in [`teams/`](teams).
**Web page:** `npm run site` builds `site/index.html` from the latest tournament results: a ranked leaderboard of every team the engine rates, with sets, pastes, a matchup grid and an update log (`site/changelog.json`). It is published as a Claude artifact (slug in `site/artifact.json`); republish it after every tournament.
**How they were tested:** [`docs/RESULTS.md`](docs/RESULTS.md) has the simulated tournament against 17 real Reg M-D tournament lists, the spread ablation and the validation against real win rates. [`docs/SIMULATOR.md`](docs/SIMULATOR.md) explains what the simulator does and doesn't model.

## What's here

| Path | Purpose |
|---|---|
| `data/` | Champions species / moves / items / abilities / learnsets / type chart, extracted from Pokémon Showdown's `champions` mod (commit in `data/SOURCE.json`) |
| `src/damage.mjs` | Gen 9 damage calculator with Champions rules (SP stat formula, Showdown's modifier order and 4096-based rounding, spread, weather, terrain, screens, Megas, abilities/items common in the format) |
| `src/spread.mjs` | Exhaustive SP spread optimizer: max an objective subject to survive / KO / outspeed benchmarks |
| `src/tune.mjs` | Spread tuner for sets without benchmarks: keeps every Speed relation, OHKO and 2HKO against the meta and moves the rest into surviving more meta attacks (`tune` in `teams/specs.mjs`) |
| `src/team.mjs` | Showdown paste import/export and Reg M-D legality checks (roster, learnsets, items, Species/Item Clause, 32/66 SP limits) |
| `src/analysis.mjs` | Team-vs-meta matchup matrix (a damage/coverage profile, not a win-rate model) |
| `meta/threats.txt` | Top-25 Reg M-D threats with usage %, sets from Pikalytics tournament data (6,240 lists, 16 Dec 2026) |
| `teams/specs.mjs` | Team definitions plus the benchmarks each spread is optimized for |
| `src/battle.mjs` | Doubles battle simulator (team preview, Megas, speed/priority, Trick Room, Tailwind, Protect, Fake Out, redirection, weather/terrain, items, Champions status rules) |
| `src/ai.mjs` | Pilots for the simulator: `HeuristicAI` (greedy), `SearchAI` (1-turn lookahead) and a pool of six play styles built from them (`PILOTS`: greedy, lookahead, aggressive, cautious, minimax, erratic) |
| `scripts/site.mjs`, `site/` | Builds the web page from the ladder results (`site/ladder.json`), the tournament results and `site/template.html` |
| `scripts/ladder-board.mjs` | Writes `site/ladder.json`: every ladder team's record, performance rating, sets and hardest opponents, from `ladder/games.json` |
| `src/prep.mjs` | Matchup preparation: solves the bring / lead / Mega choice for a pairing as a zero-sum game, so team preview mixes its picks |
| `src/tournament.mjs`, `scripts/tournament.mjs` | Parallel round-robin tournaments with Wilson confidence intervals |
| `scripts/member-search.mjs` | Member search by simulation: screens every legal single swap of a team's open slots (sets from the gauntlet, our teams and `meta/sets-extra.txt`) against the strongest half of the gauntlet under the pilot pool, then replays the best swaps and pairs of them against all 17 lists (`results/members/`) |
| `scripts/spread-search.mjs`, `src/spread-worker.mjs` | Spread search by simulation: tries the classic spread shapes and natures for every set of a team against the gauntlet, with matchup preparation and battle seeds held fixed so candidates differ only by their spread (`results/spreads/`). With `--edits`, the same for every single move and item change (`results/edits/`) |
| `scripts/holdout.mjs` | Out-of-sample test: every team against lists in `meta/<set>/` that nothing was tuned on (`--set holdout` for online events, `--set holdout-official` for official Play! Pokémon events) |
| `scripts/compare.mjs` | Candidate teams (a directory or files) against any sets of lists under `meta/`, per set and per list, pilot pool |
| `scripts/engine-rate.mjs` | Rates candidate teams in the Engine simulator (`teameval`, built from `engine/`) against list sets; the check a swap found here must also pass before it is adopted. With `--weights meta/ladder-field/weights.json` each list gets games by its ladder share and the win rate is weighted the same way; without it the Engine draws lists at random, so some can get no games |
| `scripts/forge.mjs`, `src/forge.mjs` | The forge: automated team improvement in the Engine. Single changes from real sets and usage data, raced on paired seeds, then combined, confirmed on fresh seeds and finished with the strong player and held-out lists; resumable (`results/forge/`, [`docs/FORGE.md`](docs/FORGE.md)) |
| `scripts/collect-events.mjs` | Collects finished tournaments from Limitless and Victory Road: every team and record into `meta/events/`, the top 8's full sets into `meta/events-sets/`. `--list` shows what is new |
| `scripts/record-cuts.mjs`, `meta/record-cuts/` | Real teams to test next, picked by their tournament records: the sixes with the best win-loss records and the big events' winners |
| `scripts/tour-field.mjs`, `meta/tour-field/` | The tournament field: 50 real top-8 lists weighted by what recent events played. The forge tests every change against it |
| `scripts/collect-matches.mjs`, `meta/matches/` | Every match of 150 Limitless Reg M-D events with both full teams (players only as numbers) |
| `scripts/match_model.py`, `scripts/match-model.py` | A model of those matches between people: rates a team against the tournament field at equal skill ([`docs/PEOPLE.md`](docs/PEOPLE.md)). Needs Python with numpy |
| `scripts/match-search.py`, `scripts/match-teams.mjs`, `meta/match-teams/` | Builds teams from it: the best real teams with up to two swaps, checked on events the search did not see |
| `scripts/match-core.py` | How often a group of Pokemon is brought together, how it does, and what beats it, in those matches |
| `scripts/match-sets.py` | Natures and moves that win more than the most used set in those matches |
| `scripts/sim-vs-people.py` | Checks the Engine simulator against those matches |
| `scripts/record-rating.py`, `results/records/` | Ratings of Pokémon, and of teams, from real tournament records in `meta/events`. A check on a team that uses no simulator; the forge can use it to order its swaps |
| `scripts/ladder-teams.mjs` | Per-team record on the Showdown ladder against real players (`ladder/games.json`), beside each team's simulator and Engine ratings, with its worst archetypes: the evidence for which teams to rebuild in each improvement cycle |
| `scripts/engine-xcheck.mjs` | Compares our ratings with the Engine simulator's (`results/engine/`) and checks which one matches real tournament results (`results/engine-xcheck.md`) |
| `scripts/forecast.mjs`, `src/forecast.mjs` | Tournament prep: groups the teams of recent events (`meta/events/*.json`) into archetypes, forecasts the next event's archetype mix with replicator dynamics (backtested against "same as last event"), and rates our teams against the predicted field |
| `src/rating.mjs` | Strength of schedule: Bradley-Terry ratings from every game, win rates against the strongest / weakest half of the gauntlet, and meta-usage-weighted win rates, per team and per pilot style |
| `meta/gauntlet.mjs`, `meta/gauntlet/` | 17 real tournament lists with their real win rates (`scripts/build-gauntlet.mjs`) |
| `results/` | Raw tournament output (JSON) and the naive-spread ablation teams |

## Usage

Requires Node ≥ 20 and has no dependencies.

```bash
npm test                                   # engine tests
npm run validate                           # legality-check every team in teams/
node scripts/build-teams.mjs               # re-optimize / re-tune spreads → teams/*.txt + *.benchmarks.md
node scripts/analyze.mjs teams/*.txt       # matchup tables vs meta/threats.txt
node scripts/calc.mjs teams/floette-goodstuff.txt:Floette-Eternal meta/threats.txt:Sneasler "Moonblast"
node scripts/tournament.mjs --games 72     # our teams vs the gauntlet, all six pilot styles (--pilots greedy,lookahead,... for a subset)
node scripts/report.mjs                    # rebuild docs/RESULTS.md from results/*.json
SHOWDOWN_PATH=../pokemon-showdown npm run extract   # refresh data/ from a Showdown checkout
```

`scripts/extract-data.mjs` parses Showdown's data files as text with a small object-literal parser (`src/literal-parser.mjs`); it never executes Showdown code.

## Champions mechanics modeled

- Stats at level 50: `HP = base + SP + 75`, others `floor((base + SP + 20) × nature)`; SP ≤ 32 per stat, ≤ 66 total.
- M-D balance patch: Rock Slide 95% accuracy / 20% flinch; Screech, Metal Sound, Steel Wing and Frost Breath at 100% accuracy.
- Champions abilities: Dragonize, Mega Sol, Piercing Drill, Aura Guard, Special Order and others.

## Limitations

- The battle simulator is a model, not Showdown's engine, and its pilots are much weaker than strong players. Its win rates do **not** correlate with real tournament win rates (see `docs/RESULTS.md`), so treat them as one piece of evidence. Meta spreads are assumed, since no public SP data exists.
- Effects not modeled in the calc: Supreme Overlord, Stakeout, Water Compaction, Stamina, Berserk and similar on-hit boosts. Multi-turn effects come only from passing `boosts` or `opts`.
