# Stockvish Dragonite: how it plays, how to run it, how strong it is

**Names (the owner, Dec 22, 2026).** Stockvish is the engine, and each model that plays has a name of its own. This
folder's is **Stockvish Dragonite v1.x**: the search with its settings, value network and human model, frozen under
one number. The numbers v1.0 to v1.3 are as they were; the owner renumbered the later ones on
Dec 23: **v1.4** was called 1.3.1 (d26eae8d), **v1.5** 1.3.2 (059d7bc3; on the ladder as Stockvishy) and **v1.6** 1.3.3 (14e7b1fa).
**v1.7** (6a9105eb) is on the ladder as Stockvish Bot. A version gets its number once it has passed its tests, is a candidate until then, and never
changes it (`../docs/WORKING_TOGETHER.md`).
The renumbered versions' data files were renamed too (`vnet_v14.json`, `human_policy_v14.json`, which v1.5 uses too; `vnet_v16.json`,
`human_policy_v16.json`); commits and game records from before Dec 23 have the old names (`..._v131.json`, `..._v133.json`). The new engine rebuild, another session's, is **Stockvish Tyranitar
vX.Y**. (In the team lists, Dragonite and Tyranitar are the Pokémon.)

Agent 1's part (`src/`, `tools/`). The interfaces are in `docs/ARCHITECTURE.md`; agent 2's harness in
`docs/agent2/STATUS.md`; the simulator's agreement with Showdown in `docs/SIM_FIDELITY.md`.

## Build

```bash
cargo build --release
```

Binaries in `target/release/`: `engine` (the protocol below), `arena` (matches in our simulator), `teambuild`,
`selfgen` / `train_eval` (learned evaluation), `analyze` (one search, printed), `selfplay` and `difftrace` (simulator
tests).

## Protocol (`engine`)

One command per line on stdin:

| Command | Answer |
|---|---|
| `vgc` | `id name ...`, `vgcok` |
| `isready` | `readyok` |
| `position <state JSON>` | nothing (`info error ...` if the state is bad) |
| `go movetime MS [threads N] [dets K] [human X]` | `info ...`, `bestmove <Showdown choice>`, `policy [{"choice","p"}...]` |
| `oppdid A B` | `info belief P` (the adaptive prior, below) |
| `newgame` | nothing (resets the adaptive prior; `teampreview` does too) |
| `teampreview <state JSON> [movetime MS] [threads N]` | `bestmove team 1234...`, `policy [...]` |
| `quit` | |

The state JSON is the harness's (`harness/state.js`). `dets` is how many guesses at the opponent's hidden
information the search plays against (default 4 with `"cts": true`, 2 with open sheets).

## How it decides

- **A turn is a simultaneous-move matrix game.** Rows: our joint choices for both slots (moves, targets, Mega,
  switches; useless ones pruned: an attack into an immunity, a status move that fails). Columns: the opponent's.
  Each cell is the evaluation after simulating the turn (our own Showdown-faithful simulator, `src/sim/`) with
  random rolls; cells are sampled where the equilibrium plays, and the game is solved by regret matching+
  (`src/search/nash.rs`). The engine plays the equilibrium's mixed strategy (dust under 3% dropped).
- **Two-turn lookahead** for the pairs the equilibrium plays (half the time budget): the cell's value becomes a
  nested matrix game over the next turn's reduced choices.
- **Hidden information** (`position::determinizations`, `search_multi`): the opponent's unknown items, abilities,
  moves, stat points and which Pokémon were brought are drawn from usage statistics (or the harness's inferred
  sets); the opponent may play differently in each guess, we play one strategy against all of them (a Bayesian
  matrix game, `nash::solve_blocks`).
- **Human players' habits** (`src/search/human.rs`, `data/human_policy.json`): a model of how ladder players
  choose, fitted on ~70,000 open-sheet Champions games (Reg M-A and M-B, VGC-Bench's logs): for each active
  Pokémon, a softmax over its legal options scored by a small network (32 hidden units, `fit_human_mlp.py`; a
  linear logit with `fit_human.py`) on features of each option (Protect and its repeats, Fake Out, Tailwind and Trick Room,
  redirection, damage and KOs, targets, switch-in matchups, how often that species clicks that move), pair features
  for the two Pokémon together (double targets, Fake Out plus Tailwind, Helping Hand plus an attack), and at team
  preview how often each species leads, comes in the back or stays home. With `hp=X` (players) or `go ... human X`
  (engine) the search assumes the opponent plays that model with probability X and its best otherwise (a restricted
  Nash response: each cell's value becomes X x the row's value against the model + (1-X) x the cell's), and
  samples where the model plays.
- **The adaptive prior** (`engine`, and `ad[=P]` for arena players): the human weight above is the base weight
  times the engine's belief that this opponent plays like the logged games rather than like the equilibrium. The
  belief starts at 0.8; after each turn the client reports what each opposing Pokémon did (`oppdid move:fakeout
  switch:incineroar`, `-` for not seen; `tools/engine_player.js` reads it from the battle log), and the engine
  updates the belief by how likely that was under the human model and under the plain equilibrium of its last search
  (each mixed 4:1 with uniform so that no single turn decides). Off by default; `$VGC_ADAPT=1` turns it on, for
  an opponent who may be reading the engine (it trades a few points against ladder-like play for much less
  exploitability: headroom audit in the log).
- **Team preview**: a 90 x 90 matrix game over (lead pair, back pair) choices scored by fast greedy playouts
  (`src/search/preview.rs`).
- **Evaluation** (`src/search/eval.rs`): a hand-made win probability (Pokémon left, HP, status, boosts, Tailwind,
  screens, Trick Room), or the learned one when `data/eval_weights.json` holds weights (a logistic model on 20
  features, `src/search/features.rs`, fitted on self-play results by `train_eval`). `VGC_EVAL=heuristic` forces the
  hand-made one; `VGC_EVAL_WEIGHTS=FILE` loads other weights.

## Players (`arena`, `teambuild`, `selfgen`)

`random`, `greedy` (most damage now; team preview by one-on-one matchups), `quick[:N]` (one-turn matrix game over
reduced choices, N samples a cell: ~30 games/s a thread), `search:MS[:dF][:max][:sN][:h][:m=PATH][:p=MS]`
(d: share of the time for the two-turn phase; max: play the likeliest choice; sN: simulation cap; h: hand-made
evaluation; m=: another evaluation model; p=: team preview by the playout matrix game instead of the matchup
heuristic; hp=X: the human policy's weight in the opponent's play), `human[:max]` (plays the human policy: a draw
from it, or its likeliest choice; a stand-in for ladder players).

### The six player archetypes (`st=NAME`, `style=NAME`)

The team builder's pilot styles (teambuilder/src/ai.mjs, `PILOTS`) played on the engine's search: same search, a
different way of taking the choice from it (`src/search/style.rs`). `st=NAME` in `arena`'s `search:` spec,
`style=NAME` in the harness engine player (`$VGC_STYLE`; for moves it replaces `pick`).

| Style | Takes |
|---|---|
| greedy | the search's likeliest choice, always the same in a position (`pick=max`) |
| lookahead | a draw from the search's mixed strategy: the engine's own play |
| minimax | the likeliest choice of the equilibrium with no human prior (searches with `hp` 0: the opponent finds its best replies); `$VGC_MINIMAX=mix` draws from it instead |
| aggressive | among the good choices, the one that attacks hardest: damaging moves (more for more power), both into one target, a Mega; Protect and switches last |
| cautious | among the good choices, the best worst case over the opponent's plausible replies (`row_worst`: the columns with 3% or more of the opponent model, and its three likeliest); Protect and switches break ties |
| erratic | a draw from the search's mix flattened (each share to the power 1/2), dust under 1% left out |

The good choices are the mix's support: the likeliest choice and every choice with 5% or more of the mix, within 4
points of the likeliest's value. In an equilibrium every choice in the support is worth the same, so the style's
taste costs little. A first version took the choices within a few points of the best *row value*; row values are
noisy at short searches and picking by them cost 40 to 90 Elo (taking the best row value alone: -40).

In our simulator (40 ms, 300 games each on held-out ladder teams, seed 201), against `search:40:hp=0.9:max` and
against the human-policy bot:

| Style | vs the engine | vs human bot |
|---|---|---|
| greedy (= `max`) | 0.500 | 0.950 |
| lookahead | 0.497 | 0.957 |
| aggressive | 0.453 | 0.963 |
| cautious | 0.467 | 0.963 |
| erratic | 0.480 | 0.940 |

## Team building

```bash
node tools/set_pool.js 80 3 > teams/pool/pool.txt      # validated sets: top 80 Pokémon x top 3 items
./target/release/teambuild teams/pool/pool.txt teams/sample/generated.txt teams/built/run.txt gens=30 pop=32 games=240 threads=4
```

Evolution (mutations: swap a member, change a member's item variant, swap two items; crossover) of teams of pool
sets, scored against the generated usage-based gauntlet plus a hall of fame of earlier winners, both sides played by
`quick`. The winners are then checked with stronger players.

With the real tournament teams:

```bash
python3 tools/real_pool.py teams/pool/pool.txt teams/pool/pool_real.txt     # the pool plus the real teams' sets
cat teams/real/*.txt teams/real/*.txt teams/sample/generated.txt > gauntlet.txt
./target/release/teambuild teams/pool/pool_real.txt gauntlet.txt teams/built/run3.txt start=teams/built/run1.txt threads=4
./target/release/teameval teams/built/run3.txt <(cat teams/real/*.txt) games=200 threads=4
./target/release/teamplan teams/built/run3.txt <(cat teams/real/*.txt) team=0 games=40 ms=1500 > plan.md
```

`teamplan` writes a game plan for one team: for each opponent team, what to bring and lead (the team preview matrix
game's mix) and the win rate when playing that way, worst matchups first.

## In Showdown

```bash
node tools/sd_arena.js --p1 eng:300:ots --p2 heuristic --games 100 --jobs 1
```

`eng[:MS][:ots|cts][:tN]` is the engine through `tools/engine_player.js` (agent 2's harness builds the state from
the protocol). A choice Showdown would reject falls back to the harness's heuristic player (counted).

## Random Doubles (`gen9championsrandomdoublesbattle`)

The player for this format is **Stockvish Ditto** (`ditto/`, its own name, versions, settings and networks), on Stockvish Bot. The library's
part is here. Showdown deals both teams: six a side, all six play, no team preview, no sheets, levels 45 to 60 by strength. The format's
name turns the mode on (`random` in it): no `--team`, always closed, spec options for preview, memory and team priors have
nothing to do. What is different:

- **Their sets.** `data/random_doubles.json` (made by `tools/random_sets.js` from Showdown's own generator) lists the sets of
  each species at its level: three on average. What a Pokémon shows leaves the ones that fit (`harness/random_sets.js`).
  Pokémon not seen yet are drawn as whole teams the generator could deal (types and weaknesses balanced, one Mega Stone).
  Each guess the search makes takes one such team.
- **Keep the table current.** Showdown changes these sets often (Dec 15 to 24: 344 to 375 entries, Choice Band and Specs
  new). After updating Showdown: `node tools/random_sets.js`, then `tools/difftest.js` on teams from `--paste`.
- **The search.** With four on the bench a side has some 95 joint choices. When a side has more than four Pokémon the search
  keeps their likeliest choices and our best by a quick look, as many as let the first pass fit in 30% of the time
  (`wide_size`); replacements after a knock-out are chosen in turn instead of by every pair.
- **People's games.** `tools/logs/fetch_replays.py` with this format, then `tools/logs/ingest_random.js` (`--closed` adds
  what one player knew) gives the same records as ingest.js; `tools/train/tune_human.py` adapts a human model to them.

## Browser (WebAssembly)

`web/build.js` builds `web/dist/`: `vgc.wasm` (the library, one thread, its clock from the host's `env.now_ms`) and
`worker.js` (a Web Worker bundling the log reader, `tools/logs/ingest.js`, and the WASM loader). The site's
`/review/` and the App's browser build talk to the worker with messages.

Today (the review page):

| Message in | Messages out |
|---|---|
| `{log, ms}`: a finished Showdown log with both sheets (`|showteam|`), think time a turn | `start {teams, winner, names}`, then per turn `rows {turn, rows: [...]}` (the review rows of `review --json`: `p1_win`, `played`, `best`, `loss`, `verdict`, `rank`, `slot_match`...), then `done`, or `error {error}` |

For the App (built Dec 20, `web/test_best.js` checks it on live positions):

| Message in | Answer |
|---|---|
| `{op: "best", id, log, request, ms, sheets: "open" \| "closed", teams?: [p1Export, p2Export], top?: 10, seed?, plays?: [choice...]}`: the battle's log so far as one player sees it, and that player's current `|request|` JSON (an object or its text) | `{op: "best", id, choice, policy: [[choice, p]...], values: [[choice, win]...], value, p1_win, sims, dets, sheets}` or `{op: "best", id, error}` |

- `choice` is Showdown's choice string (`"move 1 2, move 3 -1 mega"`, `"switch 4, pass"`, `"team 1234"`): the
  likeliest choice of the search's mix (`pick=max`, which beat drawing from the mix 50-30 in Showdown). `policy` is
  that mix. `values` holds the `top` choices with the highest win chance against the opponent's predicted play,
  best first; `plays` are legal choices to value even where the search would leave them out (not Mega Evolving, a
  second Protect in a row), and are in `values` whatever `top` is. `value` is the player's own win chance and `p1_win` player 1's. A team preview request answers the
  same way, with `playouts` in place of `sims`, `dets` and `values`. A request with a single legal choice answers
  at once (`forced: true`).
- The position is built from the log and the request as the ladder player builds it (`harness/state.js`, bundled).
  Our sets come from `teams` when given (for stat points; Champions' "EVs:" lines are stat points), else from the
  request. On open sheets the opponent's come from `teams`, else from the log's `|showteam|`. With neither, or with
  `sheets: "closed"`, the engine fills what wasn't seen from usage (4 guesses). The browser build doesn't run
  `harness/infer.js` (it needs the damage calculator), so on closed sheets it plays a little weaker than the ladder
  player.
- `ms` is the search's time for moves. Team preview may take longer (its playouts have a minimum). Calls are
  answered in order. The worker can't be interrupted: to cancel, terminate it and start a new one.
- Review is unchanged (above). The engine side is `wasm::vgc_best` (`advise::best`), which takes the position JSON
  the engine's `position` command takes.

## Results so far

See the log at the end of this file.

## Log

- Dec 16: search:100 beat greedy 26-14 in our simulator; greedy beats random 199-1. Heuristic team preview +74 Elo
  over random for greedy (4,000 games). quick beats greedy 57% (400 games).
- Learned evaluation (linear, 20 features, 6,000 self-play games): test log loss 0.451 (coin 0.693), 77% of results
  called. Equal simulations: 368-232 over the hand-made evaluation (+80 Elo). With the full damage calculation in
  its features it was half as fast and tied at equal time (200-200); with a damage formula instead (0.74 us a
  position) it won 168-132 at equal time (+42). Gen 0 + 1 data (10,000 games): log loss 0.448.
- Search scaling (one-turn phase only, a bug kept the lookahead off under a simulation cap): 40k vs 10k simulations
  113-87 (+45 Elo).
- Showdown, against agent 2's heuristic player (damage calc, Fake Out, Protect when threatened, speed control,
  matchup switching): 36-24 at 300 ms on a loaded machine, 27-13 at 200 ms; random team pairs (before paired games).
- Simulator merged with the fidelity fixes (docs/SIM_FIDELITY.md): 100/100 games identical to Showdown on a fresh
  seed at f=0 and f=0.5.
- Team build run 1 (teams/built/run1.txt). Checked in real Showdown with agent 2's heuristic player on both sides
  against the usage gauntlet (300 games each, the built team fixed on one side): built-01 229-71 (76%), built-05
  217-83 (72%); the best gauntlet team by our own ranking, gen-004, 170-130 (57%).
- Note for agent 2: `harness/battle.js` decides the winner by player name, so two players with the same name (e.g.
  heuristic vs heuristic) always credit p1. `tools/sd_arena.js` names its players "A ..." and "B ...".
- Evaluation with 28 features (speed control, Focus Sash, redirection, Intimidate in the back, Protect ready, lost
  items, priority...). Older 20-feature weights are padded with zeros. gen012 linear weights (15,000 games) made the
  default: 214-186 over gen01 at 100 ms (+24 Elo, not significant).
- Real teams: agent 2 collected 61 Reg M-D tournament teams (teams/real, Las Vegas Regional and online events). Run 1's
  built teams against them (quick player, 120 games each): 0.48-0.70, against 0.73-0.82 on the usage gauntlet: run 1
  had fitted the ladder usage teams. The usage priors now blend the real teams in (tools/blend_real.py:
  data/usage_chaos.json + teams/real -> data/usage.json; since Dec 20 also the 8,981 Reg M-D ladder teams), and team building runs on a pool with their 163 sets
  (teams/pool/pool_real.txt) against a gauntlet of the real teams (counted twice) and the 100 usage teams.
- 28-feature weights trained on 5,000 new games (gen 3): held-out log loss 0.4644 against gen012's 0.4649 on the
  same games; at 100 ms they tie gen012 197-203. An MLP (16 hidden) overfits (best 0.4604, then worse). The linear
  evaluation looks saturated on these features; gen012 stays the default.
- Showdown with the real teams, paired, 300 ms a turn, against agent 2's heuristic player: open sheets 46-14 (77%),
  closed sheets 44-16 (73%); no illegal choices in 1,074 decisions. Engine against itself with closed sheets,
  1,000 ms against 250 ms: 30-30, so more time buys little now.
- Simulator, real teams: team preview by the playout matrix game (1 s) over the matchup heuristic 160-140 (+23);
  3-turn playouts (then the evaluation) over playouts to the end 160-140 (+23); the two-turn phase (d0.5) over
  none 157-143 (+16). None significant alone.
- Team preview by the playout matrix game with 3-turn playouts against the matchup heuristic: 321-279 over 600 games
  (+24 Elo). The engine's `teampreview` and `teamplan` now use 3-turn playouts.
- Closed sheets, 12 determinizations against 4, in Showdown: 36-24 and 27-33 at 1,000 ms, 45-35 at 300 ms: 108-92
  (54%, +28 Elo, not significant). The default stays 4.
- Team build run 3 (pool with the real sets, gauntlet of the real teams twice and the usage teams, 30 generations,
  started from run 1): it settled on Milotic / Indeedee-F / Dragonite-Mega / Basculegion / Rillaboom / Sneasler.
  Against the real teams (in its gauntlet), quick on both sides, 200 games each: run 3's teams 0.60-0.82 (most
  0.78-0.82), run 1's 0.58-0.68. Out of sample, against agent 2's 100 usage-v2 teams: run 3 0.77-0.85, run 1
  0.73-0.78. Search (20 ms) on both sides against the real teams, 120 games: run 3 0.64-0.73, run 1's best 0.575.
  In Showdown with agent 2's heuristic player on both sides, against the real teams (400 games): run 1's built-01
  68%, run 3's 64-68%: that player doesn't use Trick Room and Follow Me as the run 3 team needs.
- The same check with the engine on both sides in Showdown (200 ms, the built team fixed against the real teams,
  100 games each): run 3's built-02 60-40 with open sheets and 51-49 with closed, run 1's built-01 47-53 and 48-52.
  In our simulator, search 200 ms on both sides: built-02 0.65. So the edge of a built team shrinks as the players
  get stronger (quick 0.81, search 20 ms 0.73, 200 ms 0.65, the engine in Showdown 0.55): the quick player that
  scores teams in `teambuild` overrates them, though it ranks run 3 over run 1 as the stronger players do. Run 4
  refines run 3 with search (10 ms) as the fitness player against the real teams.
- Playing the likeliest choice instead of drawing from the mix (`max`): 163-137 against the mix at 150 ms (+30,
  not significant); drawing without the choices under 15% (`cut=0.15`): 156-144 (+14).
- Lookahead by greedy rollouts (spec `r=N`) instead of the next turn's matrix game: 2 turns 144-156 (-14), 4 turns
  125-175 (-58). The matrix game stays.
- Share of the time for the two-turn phase at 150 ms: 0.3 151-149, 0.8 142-158 against 0.5. Flat: the search's
  settings are not what limits it now.
- Reliability in Showdown: closed sheets at 150 ms against the heuristic player on agent 2's 100 usage-v2 teams
  89-61 (59%), open sheets against random 100-0; no illegal choices or engine errors in 2,080 decisions.
- Open against closed sheets on the same games (150 ms, heuristic opponent, usage-v2 teams, 150 games): 103-47 (69%)
  against 89-61 (59%). Hidden information costs about 10 points of win rate there (4 points with the real teams).
- Closed sheets, 8 against 4 determinizations at 1,000 ms: 40-40. Every fallback in these runs (6 of ~1,650
  decisions) was a commanding Tatsugiri: Commander isn't simulated (docs/STATUS.md, known gaps).
- Final check of the day, Showdown, closed sheets, 300 ms, real teams, 200 paired games against the heuristic player:
  136-64 (68%, +131 Elo [+80, +182]); 12 fallbacks in 1,815 decisions.
- Self-play on the real and usage-v2 teams (gen 4: 12,000 games, 92,600 positions, search 30 ms). Trained on gen 3 +
  gen 4: linear held-out log loss 0.4520, an MLP (16 hidden) 0.4442; on gen 4's held-out games gen012 scores
  0.4641 and the new linear 0.4538. At 100 ms against gen012: linear 206-194 (+10), MLP 202-198 (+3). Better
  predictions, same play: the search's choices hang on differences between positions one turn apart, which these
  features already rank alike. The gen34 linear weights are the default now, for their calibration on real-team
  positions (the advisor's win chance).
- Team build run 5 (search 10 ms as fitness, 16 generations, from runs 3 and 4): Kingambit / Farigiraf /
  Basculegion / Indeedee-F / Mega Dragonite / Sneasler. Against the real teams with search 20 ms on both sides, same
  240 games: 0.754 against run 3's built-02 0.604. Showdown, the engine on both sides, 100 games each, same seeds as
  run 3's: open sheets 54-46 (run 3: 60-40), closed 65-35 (51-49); 119-81 in all against 111-89. It is team A in
  docs/TEAMS.md now, run 3's team B.
- A second seed, closed sheets, engine on both sides: team A 61-39, team B 44-56. Over the three 100-game Showdown
  runs: A 180-120 (60%), B 155-145 (52%).
- Commander in the simulator (Showdown's Champions mod): the Tatsugiri jumps into an allied Dondozo on its own
  entry, the Dondozo's, or any Update (its queued actions cancelled, `|-activate|...|ability: Commander`), the Dondozo
  gets +2 Atk/Def/SpA/SpD/Spe and is trapped, neither can be dragged out, the Dondozo can't pivot or Baton Pass, Eject
  Button doesn't fire on either; the Tatsugiri only passes, nothing hits it (Helping Hand aside), single-target moves
  at it go at the other foe and spread moves skip it; it leaves when the Dondozo faints. Order Up adds +1 Def
  (Droopy), Spe (Stretchy) or Atk (Curly, and Megas). The position importer and the harness's tracker read the
  volatiles from Showdown's log. Differential test on `teams/test/commander.txt` (four teams, Commander active in
  about 1 game in 3): 900/900 identical, and 1,000/1,000 at f=0.5 on two more seeds. The engine in Showdown with
  those teams: no fallbacks in 835 decisions over 64 games (it had needed one for every commanding turn).
- Found on the way, all now matching Showdown: Avalanche and Revenge double only against the Pokémon that hurt
  the user this turn (they doubled after any hit); Follow Me and Rage Powder turn Dragon Darts into a single-target
  move; Dragon Darts aimed at a fainted ally goes at a random foe; confusion self-hits get past Magic Guard (they
  count as a move: Sturdy and Focus Sash apply); a Pokémon forced out loses its queued move even if it is dragged
  back in the same turn.
- The rest of the real-team differences, found by the differential test and all matching Showdown now: Fling (power
  from the item, the item gone after the move, its status or flinch); Protean and Libero (once per entry, again after
  Mega Evolution); King's Rock's flinch; Wandering Spirit (Showdown's Skill Swap: it also swaps when the hit knocks
  the holder out, and the new ability starts); Water Compaction; Steelworker, Transistor, Dragon's Maw, Rocky Payload
  and Water Bubble modify the attack stat, not the move's power; a resist berry isn't eaten when the hit lands on a
  Substitute; Wide Guard, Quick Guard, Crafty Shield and Mat Block fail when the user moves last (and then don't feed
  the Protect counter); Psychic Terrain, Wide Guard and Quick Guard stop a move before a Protect-like does (no
  Baneful Bunker poison on a Fake Out the terrain blocks); Sucker Punch fails on a target that must recharge;
  Unaware ignores the attacker's accuracy stage (and an Unaware attacker the target's evasion); a partial trap ends
  when its source has fainted or left; Synchronize passes the same status back (Toxic stays Toxic), allies included,
  but not Toxic Spikes'. The harness's tracker reads Showdown's Skill Swap line (`|-activate|A|Skill Swap|B's|A's|[of]
  B`). Real teams: 11,998 of 12,000 games identical (four seeds, three RNG values), against 372-379 of 400 before.
- Dec 17, search depth and time. A persistent SM-MCTS tree with regret matching (`src/search/mcts.rs`, open-loop:
  nodes by joint-choice path and the shape of the next turn's options, chance re-sampled each visit): pure from the
  root (`mcts:MS`) it gets ~3,000 iterations a move at 150 ms and the 68 x 75 root leaves nearly every visit on a
  new child (20-20 against search:150, 40 games). As the lookahead below the root's matrix game (`search:MS:t=N`,
  replacing the one-sample nested matrix game): 56-44 at 150 ms (t=3, 100 games), 45-55 at 600 ms, and 489-511 at
  40 ms over 1,000 games. Time itself: search:160 against search:40, 504-496 over 1,000 games (+3 Elo, +-21); the
  tree at 600 ms against 150 ms 48-52. So more search buys nothing measurable: the evaluation (and what it can
  see), not the search, limits play. `bench_search` times the pieces of a visit (real teams, contended machine):
  full candidates 2.2 us, reduced candidates 12.8 us (damage calcs), one turn 11.3 us, evaluation 1.4 us; the tree
  keys nodes by the cheap full lists and computes the reduced ones once per node.
- Dec 17, human games. VGC-Bench's open-sheet Champions logs (Reg M-A, M-A Bo3, M-B, M-B Bo3: 88,905 battles,
  MIT; `tools/logs/split.py`, `ingest.js`) give ~70,000 usable games and 517,000 turn positions with both sides'
  sets and what each Pokémon did. (openVGCengine's released network, the forum bot mentioned as a starting point,
  sits in GitHub Releases, which this environment can't download; it is also a policy network for a different
  engine's encoding, so it would have needed a port anyway.)
  - Evaluation weights fitted on the human games' outcomes (`logfeat`, alone or mixed with self-play) score better
    on human positions but play the same: 508-492 and 488-512 against the self-play weights over 1,000 games each.
  - The human policy (`search::human`, above): held-out Reg M-B choices, log loss 1.721 per Pokémon's choice
    (uniform 2.249; the linear logit 1.758); per side and turn with the pair weights 3.436. A bot that plays it
    (`human:max`) beats `greedy` 222-178.
  - Searching with it (`hp=X`, real teams): against the human bot (likeliest choice), plain search:40 wins 66.5%,
    hp=0.5 81%, hp=0.9 86%; against plain search at 40 ms hp=0.9 wins 1,055-945 over 2,000 games (it averages
    over the columns the model plays, so two samples a cell are less noisy), 200-200 at 150 ms; hp=1 519-481.
    In Showdown against agent 2's heuristic player (300 ms, real teams, 360 paired games over two seeds):
    309-51 (85.8%) with hp=0.9 against 273-87 (75.8%) without. The engine now uses 0.9 by default
    (`VGC_HUMAN_WEIGHT` or `go ... human X` to change it).
- Dec 17, value network (`search::vnet`, `data/vnet_weights.json`, now the default evaluation; `VGC_EVAL=linear`
  for the old one). Per-Pokémon features (64: HP, status, boosts, stats, types, item and role flags, rough damage
  dealt to and taken from each foe, speed against the foes on the field) through a shared 32-unit layer, summed per
  side (all, and those on the field); a 64-unit head over both sides' sums, each side's conditions and the 28 linear
  features, and the field; antisymmetric. Data: `vgen` (self-play, `quick` against `quick` with 10% random choices,
  150,000 games, 522,000 positions) and the human games (`logfeat --vnet`, 490,000 positions); `train_vnet.py`
  (torch, CPU, under a minute an epoch). Held-out log loss: on self-play positions 0.389 against the linear
  evaluation's 0.453; on Reg M-B human games 0.523 against 0.559. About 8 us an evaluation against 1.5 us.
  Arena, real teams, 40 ms, human prior on both sides: against the linear evaluation 558-442 (+40 Elo, 1,000
  games); against the human-policy bot 873-127 (linear 861-139). Networks trained on one source only: self-play
  only 503-497 against linear and 898-102 against the bot (it does no better than linear on human positions,
  0.560); human only 889-111 against the bot. The mixed and self-play networks tie, 500-500.
  A flaw in that data: `teams/pool/pool_real.txt` is a set pool (one Pokémon a line), and `vgen` read it as 377
  one-Pokémon teams, so part of the self-play games were one-on-one or lopsided. `vgen` now skips teams of fewer than
  four (`VGEN_DEBUG=1` prints each game's length and result); the next generation is trained on clean games.
- Dec 17, value network, second generation (now `data/vnet_weights.json`): the same network trained on clean
  self-play (`quick` against `quick`, 10% random, 120,000 games, 873,000 positions, every team of four or more from
  `teams/real`, `teams/generated`, `teams/sample` and `teams/built`) and the human games. Reg M-B human positions:
  log loss 0.507 (first generation 0.523, linear 0.559). Arena, real teams, human prior on both sides, against the
  first generation: 1,044-956 at 40 ms (2,000 games, two seeds), 226-174 at 150 ms (+45 Elo); against the
  human-policy bot 895-105.
- Dec 17, value network, third generation (not adopted). Self-play by the search player with the second
  generation (`search:20` both sides, 10% random, 33,600 games, 232,000 positions; `VGEN_VALUES=1` also records
  each search's own value, and `train_vnet.py --vblend X` mixes it into the targets), trained with the clean
  `quick` games and the human games. Against the second generation: results only, 528-472 at 40 ms and 191-209 at
  150 ms; results blended half with the search values, 493-507 and 210-190. Both within noise, so the second stays.
  A network twice as wide (64 and 128 units) predicts no better (held-out log loss 0.4281 against 0.4285, Reg M-B
  0.518 against 0.512): what is left of the error is the dice, or what the features don't show, not capacity.
  In Showdown against agent 2's heuristic player (300 ms, seed 71, 160 games): 144-16 (the first generation 146-14).
- Dec 17, time with the value network: search:160 against search:40 502-498 (1,000 games), the tree lookahead
  (`t=3`) at 160 ms against none 298-302 (600 games). A better evaluation didn't make more search pay: between two
  players this close to the turn's equilibrium, the dice and the team matchup decide what's left. Strength now
  shows against players who aren't at equilibrium (the human-policy bot, agent 2's heuristic player, people).
- Dec 17, the human policy by rating (`LOGACTS_SIDE_RATING=LO:HI logacts ... --score`, the player's own rating):
  log loss per choice, M-A Bo3 part 0, unrated 1.719, under 1150 1.716, 1150-1300 1.718, 1300-1450 1.696, 1450 and
  up 1.694 (2,149 choices). Higher-rated players are a little more predictable, not less, and there are too few of
  their choices for a model of their own: the one model stays.
- Dec 17, team build run 6 (`teams/built/run6.txt`): the value-network engine with the human prior as the fitness
  player (`search:10:hp=0.9` both sides), 14 generations, population 24, 160 games a team, from runs 3-5, against
  the real teams (twice) and agent 2's usage-v2 teams. It keeps team A's core and tries Volcarona for Indeedee-F.
  Checked on 600 new games against the real teams (`search:20:hp=0.9` both sides): run 6's best five 0.70-0.79,
  team A 0.78, team B 0.71. No better team than A; the fitness's 160 games pick winners by luck as much as by
  strength (its top team scored 0.70 on the check).
- Dec 17, closed sheets in Showdown against agent 2's heuristic player (300 ms, real teams, seed 73, 200 paired
  games): the engine now (value network, human prior 0.9) 172-28 (86%); the same games with the linear evaluation
  and no prior (`VGC_EVAL=linear VGC_HUMAN_WEIGHT=0`) 139-61 (69.5%).
- Dec 17, the second-generation network's calibration on the gen 3 self-play it never saw (232,000 positions): in
  every tenth of predicted chance the result matches (0.8-0.9: won 84.5%; 0.9-1: 96.9%), and by condition (Trick
  Room, each weather and terrain, Tailwind on one side or both, screens) the log loss and mean prediction track the
  results, with no condition off by more than two points. Turn 1 is a little overconfident (positions above 0.8 won
  82.3% against 86.2% predicted). Nothing points at a missing feature.
- Dec 17, team build run 7 (`teams/built/run7.txt`): the same fitness as run 6 but from a random population, 12
  generations (stopped once the population had settled). From scratch it found team A's core again (Kingambit,
  Basculegion, Sneasler, Mega Dragonite) with Incineroar and Latias or Pelipper around it. On the 600-game check:
  its best 0.728, team A 0.793. Two runs, one seeded and one not, land on A's core and neither beats A.
- Dec 17, team preview of human players (`tools/train/preview_data.py`, `fit_preview.py`; `preview_net` in
  `data/human_policy.json`, `search::human::PreviewNet`). 94,784 previews from the logs (both sheets, the four
  brought, the two leads). A model of each of the 90 choices from both teams: per Pokémon a 32-unit vector from its
  species, item, the opponent's six and its own team, per-species lead and back terms, and lead-pair and
  brought-pair terms (5% of species and items read as unknown in training, so newer species get an average).
  Held-out matchups (9,872): log loss 3.898 per preview, against 4.272 for the per-species rates and 4.500 for a
  uniform guess; Rust and Python agree to the fourth decimal (`previewcheck`). It drives the human bots' previews
  (`human`, and `search:...:pv=h`) and the advisor's new line on what the opponent will likely lead and bring.
  It doesn't improve the engine's own preview: against `search:40:hp=0.9:pv=h` (engine play, human-like preview),
  the preview search reading it scored 578-422 at 300 ms and 560-440 at 1,500 ms, reading the rates 581-419 and
  577-423, so the search keeps the rates (`pn=1` reads the network). The preview search itself is worth about
  +50 Elo there: the quick heuristic preview scored 510-490.
- Dec 17, headroom audit: where the engine can still get stronger, measured rather than assumed from flat
  head-to-head results.
  - **Search time.** `search:1000` against `search:40` (both with the human prior 0.9): 208-192 (+14 Elo, 95% CI
    -20 to +48); `search:80` against `search:40`: 521-479. 25 times the time buys at most a few dozen Elo against
    the engine's own play.
  - **Exploitability.** `x:MS:OPP_MS[:hp=X]` (`ExploitPlayer`) knows how the engine plays: it runs the engine's
    own search from the opponent's side, takes the mix the engine will draw from, and plays the best response to it
    (one turn deep, its own search with the human weight 1 and the engine's mix as the opponent's policy,
    `search::OPP_PRIOR`). Against the engine at 40 ms (600 games each, seed 144):

    | Engine's human weight | Exploiter's score |
    |---|---|
    | 0 (plain equilibrium) | 0.512 |
    | 0.3 | 0.488 |
    | 0.5 | 0.505 |
    | 0.7 | 0.613 |
    | 0.9 (the default until now) | 0.722 |
    | 0.9 at 200 ms (exploiter 40 ms) | 0.717 |
    | 0.9, adaptive (`ad`), exploiter assuming 0.9 / 0.7 / 0.5 | 0.570 / 0.558 / 0.538 |

    The equilibrium play is close to unexploitable by a one-turn best response; all of the exploitability comes from
    leaning on the human model, and more time doesn't change it. Against the human-like bots (400 games each, the
    same seeds) the fixed 0.9 weight scores 96.3% (sampled) and 86.8% (likeliest choice), the plain equilibrium
    87.7% and 73.8%, the adaptive prior 94.8% and 87.0%; adaptive against fixed 0.9 head to head: 507-493. The
    adaptive prior keeps most of the gain against the human bots and gives back most of the exploitability. It reads
    only what a client can see (each Pokémon's move or switch, not targets); reading the full choice measured the
    same (0.573 against the exploiter, 95.0% / 86.8% against the bots). In Showdown against agent 2's heuristic
    player, though (closed sheets, 300 ms, five seeds of 200 paired games, 73-77), it scored 837-163 (83.7%) against
    862-138 (86.2%) without it: the belief drifts down against that player (median 0.94, a tenth of turns under
    0.74), and the heuristic player is exploitable the way the prior assumes. Ladder opponents are people, not best
    responses to the engine, so the fixed prior stays the default and the adaptive one is an option (`VGC_ADAPT=1`,
    `ad`) for an opponent who may be reading the engine.
  - **Evaluation against the truth.** `vtruth` takes a random position from each of 400 `search:20:hp=0.9`
    self-play games and plays it out 32 more times; the playouts' mean is the position's true value under that play,
    up to a noise of m(1-m)/31 that the squared error is corrected for. On 800 positions (two seeds) the network's
    squared error is 0.0465 (R^2 0.72 of the true values' variance), the search's own root value 0.0324 (R^2 0.80).
    The error is largest at the start: turns 0-1 R^2 0.31, turns 4-6 0.84. Five evaluations on the same 400
    positions, and their strength against the current network at 40 ms (600 games, seed 150):

    | Evaluation | Squared error | Against the network |
    |---|---|---|
    | hand-made | 0.0816 | -76 Elo |
    | linear (20 features) | 0.0594 | -28 |
    | network gen 1 | 0.0508 | -13 |
    | network gen 2 (default) | 0.0476 | 0 |
    | network gen 3 (search:20 self-play) | 0.0427 | -5 |

    A line through these gives about 22 Elo per 0.01 of squared error. The network is 0.048 from a perfect
    evaluation: at most about +100 Elo at this time control, and that is an extrapolation well beyond the data
    (gen 3 is closer to the truth and no stronger). The best target we can make today, the search's own values, is
    0.012-0.014 closer than the network: worth about +30 Elo if a network learned it exactly. That is the largest
    measured headroom left in self-play; the opening (turns 0-1) is where the evaluation knows least.
  - **Is the network too small?** A version that also reads every pairing of one side's Pokémon with the other's
    (a shared 24-unit layer over both Pokémon's features, summed over the 16 pairs, beside the per-Pokémon sums;
    `VNET_PAIR=24` in an experimental copy of `train_vnet.py`) fits the training positions better (0.370 against
    0.375) and the held-out ones exactly as well (log loss 0.3904 both, 1.05M quick and search self-play positions).
    Earlier, a network twice as wide measured the same (0.4281 against 0.4285). Size and shape aren't what limits
    the evaluation; single-game results as targets are (a game's result is the truth plus a coin flip of variance
    about 0.09 per position), and gen 3, trained on the search's own games and closer to the truth, was no stronger.
  - **Training data for the evaluation** (scored on 981 ground-truth positions from `vtruth`, two seeds, with
    `vtruth_score.py`, and on held-out Reg M-B human positions, `h_regmb`, 2,131 rows):

    | Network (trained on) | Squared error vs truth | Turns 0-1 R^2 | Human M-B log loss |
    |---|---|---|---|
    | gen 2, the default (quick self-play + human games) | 0.0457 | 0.26 | 0.507 |
    | quick + search self-play, no human games | 0.0421 | 0.30 | 0.534 |
    | the same, targets half search values / all search values | 0.0426 / 0.0427 | 0.29 / 0.31 | |
    | quick + search self-play + human games | 0.0442 | 0.32 | 0.513 |

    The data mix trades self-play accuracy against human-game accuracy, and the search's values as targets don't
    beat results. The self-play-only network in the arena: +14 Elo at 40 ms (520-480, CI -8 to +35) and 200-200 at
    150 ms, as the error fit predicted (about +8). The default stays: the engine's opponents are people.
  - **The human model.** Species and move embeddings beside the option features (`fit_human_emb.py`,
    `search::human::OptionEmb`, the `emb` entry of a policy file) predict held-out choices better: Reg M-B 1.6876
    against 1.7208, M-B Bo3 1.7094 against 1.7432 (`logacts --score`). In play it changes nothing (800 games each,
    seed 160, the policy with `emb` loaded; `he=0` and `human:old` switch it off for one player):

    | Engine's prior | vs new bot | vs new bot (likeliest) | vs old bot | vs old bot (likeliest) |
    |---|---|---|---|---|
    | new model | 96.6% | 84.9% | 96.6% | 85.9% |
    | old model | 96.8% | 85.6% | 98.0% | 87.0% |

    A 2% better prediction of people's choices buys nothing measurable, even against a bot that plays the better
    model; the prior's gain comes from the habits both models share. The default policy stays as it was.
  - **Summary.** Every lever measured: search time (+14 Elo for 25 times the time), evaluation size and shape (no
    gain), evaluation targets and data (at most +14 Elo in self-play, at a cost on human games; a perfect evaluation
    about +100 by extrapolation), team preview (the human preview network: no gain), the human model (no gain in
    play), team building (runs 6 and 7: no team beats A), the human prior's weight (more exploitation means more
    exploitable; the adaptive version trades 2.5 points for safety). What is left is what self-play can't show:
    how real players differ from the logged-play bots, which only games against people will measure.
- Dec 18, hidden information (closed team sheets). Against agent 2's heuristic player (300 ms, real teams, the
  same five seeds 73-77, 200 games each): open sheets 897-103 (89.7%), closed 862-138 (86.2%). Head to head, the
  engine with open sheets against itself with closed: 209-191 (+16 Elo, CI -18 to +50; 400 games, seed 80).
  Knowing every set the opponent brought is worth about 3.5 points against that player and little against the
  engine. Agent 2's set inference (`harness/infer.js`: damage rolls, speed order, items that didn't activate),
  through `harness/engine_player.js`, against the same engine filling unknowns from usage alone (`noinfer`):
  350-50 against 348-52 (seeds 73-74). Better inference can win back at most those 3.5 points, and this one wins
  none of them.
- Dec 18, does the value network want more data? Trained on the first quarter, half and all of the quick
  self-play positions (207k, 415k, 829k), scored against the 981 ground-truth positions: squared error 0.0500,
  0.0481, 0.0469 (turns 0-1 R^2 0.22, 0.22, 0.24). Each doubling buys less (-0.0019, then -0.0012: 2-4 Elo by the
  error fit), so more of the same data is near its end. Search self-play positions did more than volume (0.0421
  with them), and that network measured +14 Elo at 40 ms and even at 150 ms.
- Dec 19, Reg M-D ladder data. 18,423 public Bo3 replays (open sheets, bots left out; `tools/logs/fetch_replays.py`)
  give 8,981 distinct ladder teams (`teams/ladder`). The human-habits model needs no refit: on 683 of these games
  its log loss is 1.733 over 15,236 choices, as on the Reg M-B games it was fitted on (1.69-1.74). A ladder team
  (Snow: Ninetales-Alola, Glimmora, Mega Raichu Y, Kingambit, Ceruledge, Mega Staraptor) beats every team the
  engine built: 84% against the tournament teams (A 79%), 86% against 2,240 held-out ladder teams (A 82%), 84%
  head to head with A (search 20 ms both sides, 600-1,000 games). Now team S in `docs/TEAMS.md`.
- Dec 19, why the builder missed it. Run 8 (quick player, the pool with 1,914 ladder sets, gauntlet of tournament and
  rated ladder teams, S and A among the starting teams) rated S and the Volcarona teams alike (~75%) and kept the
  Volcarona family: the quick player can't tell them apart, the search player can (86% against 77%). Run 9 (search
  player, 12 generations) kept the Volcarona family too: its best scores 77.5% against the ladder teams and 79%
  against the tournament teams, below S, but beats S 62% head to head. The hall of fame (a quarter of each
  generation's games against earlier winners) rewards beating the builder's own champions, and in Reg M-D that is a
  cycle: the Volcarona / Trick Room family beats S, and S beats A and the meta. Volcarona is on 2.7% of ladder teams, so for the ladder the meta gauntlet alone is the right
  fitness: run 10 turns the hall of fame off (`hof=0`).
- Dec 19, run 10 (`hof=0`, search player, 12 generations of 12 teams, 192 games each): every generation's best was
  S or a variant of it (Aurora Veil or Light Clay on Ninetales, Regieleki for Raichu). Over 1,000 paired games none
  beats S: against held-out ladder teams 81.5% / 80.5% / 78% against S's 79% (seed 11) and 81% against 82% (seed 12),
  against the tournament teams 80-84% against 84.5%. Seeds move a team's score by up to 7 points against the ladder
  set (S 86%, 79%, 82%), more than the printed interval, so only paired games within one run compare teams. The
  human-habits model as the opponent's whole policy (`opp=human`) loses 98-100% of games to every team, so it can't
  rank them.
- Dec 20, ladder priors for closed sheets. The engine with priors blended from half the ladder teams (2,345, from
  the first 10,234 replays) against the same engine with the old priors (Reg M-C ladder stats and the tournament
  teams), closed sheets, 150 ms, in Showdown, on the other half's teams: 211-189, then 446-354 on new seeds, 657-543
  in all (54.8%, about +33 Elo, 95% interval about +13 to +53). Knowing the meta's real sets is worth more than the
  3.5 points (+16 Elo) of knowing the opponent's exact sets, as the old priors described a different meta.
  `data/usage.json` now blends all 8,981 ladder teams in (`tools/blend_real.py --ladder
  teams/ladder/regmd-bo3.txt.gz`); the ladder teams show no stat points, so spreads still come from the Reg
  M-C stats and the tournament teams.
- Dec 20, natures. `blend_real.py` read every tournament set's nature as Serious (Showdown's pastes end their lines
  in two spaces, and it looked for lines ending in "Nature"), so since the tournament teams were blended in (Dec 16)
  the priors gave many sets a neutral nature, and the 53 species the Reg M-C stats lack (Regidrago, Heatran,
  Regieleki...) had no spreads at all (the engine's fallback: Serious, 32 Atk / 32 Spe). Now the natures are read,
  the spreads are blended by the number of sets that show stat points (not all sets), and each species' spreads are
  moved toward the natures of all its tournament and ladder sets (every ladder set shows its nature); a nature with no
  spread gets the species' commonest stat points on its attacking side, or 32 in the attacking stat its moves use and
  32 Speed (32 HP when slow). Held out as before (priors from the ladder's training half, the test half's teams,
  closed sheets, 150 ms, Showdown): fixed against unfixed 429-371 (53.6%, +25 Elo, 95% interval +1 to +49).
- Dec 20, stat points for team S (`spreadopt`: each member's spreads scored by 1v1 races against 600 rated ladder
  sets, damage tabled by stat value, the leads' Intimidate, Snow and Mega Evolution applied). Its best spreads all
  trade attack for bulk (Raichu 20 HP / 20 Def / 2 SpA / 24 Spe; Glimmora Calm 30 HP / 6 SpA / 30 SpD...). In
  paired games (1,000 per team, search 20 ms both sides), each change against S's own spreads:

  | Change | Held-out ladder teams | Tournament teams |
  |---|---|---|
  | none (S) | 84.0% | 78.3% |
  | Glimmora | 82.4% | 81.1% |
  | Ninetales-Alola | 81.1% | 80.7% |
  | Ceruledge | 81.5% | 79.5% |
  | Kingambit | 81.0% | 77.3% |
  | Raichu | 77.5% | 72.3% |
  | all five | 72.9% | 73.9% |

  No change gains on both sets; the bulkier Raichu, which many ladder players run, loses six points on each. The
  race model leans to bulk because a 1v1 exchange rewards surviving one more hit, while doubles games are won by
  two Pokémon focusing one and by moving first: S's spreads (fast, full attack) stay. `spreadopt` stays as a
  calculator (speed tiers, what survives what), not as a spread picker.
- Dec 20, the value network on Reg M-D. Gen 2 fine-tuned (3 epochs, from its weights) on its own data plus the 121k
  M-D ladder positions (`h_md_train`, counted twice) and 47k quick self-play positions on M-D ladder teams. On the
  370 held-out M-D games' positions (2,564): log loss 0.441 against gen 2's 0.470, accuracy 78.4% against 75.3%.
  Arena, 40 ms, held-out ladder teams, 1,000 games: 505-495 (+3 Elo, CI -18 to +25), so no stronger against
  itself; its gain is in reading human positions, which is what reviews and advice see.
- Dec 20, weather and terrain turns in the network's inputs. A review called a double Protect a 15-35 point blunder
  (2v1 against Mega Froslass with five turns of snow left); 200 playouts from each choice give double Protect 31-33%
  and the recommended attacks 21-23%, under both networks. The player double-protected twice and won: the plan is
  to stall the snow. The network saw snow as on or off (`vnet::encode` had no turns left for weather or terrain), so
  it couldn't value that. `FG` is now 12 (weather turns left / 5, terrain turns left / 5); networks with the old
  `FG_OLD` = 10 load with zero weights there and evaluate exactly as before (checked: same values), and
  `train_vnet.py --init` pads them the same way. All data is regenerated with the new inputs (`logfeat --vnet` on
  every human record; `vgen` 150,000 quick-vs-quick games on M-D ladder teams).

  Results: on the 2,564 held-out M-D positions, the network trained from scratch with the new inputs
  (`w12_scratch`) has log loss 0.451 and accuracy 77.7%; one fine-tuned from gen 2 (`w12_init`) 0.450 and 77.3%. In
  the arena (40 ms, held-out ladder teams, 1,000 games against gen 2) `w12_scratch` won 516-484 (+11, CI -10 to
  +33) and `w12_init` 515-485. On the snow-stall position, the one-ply values for [double Protect, Matcha +
  Protect, Matcha + Gunk Shot] are gen 2 [0.21, 0.33, 0.44] and `w12_scratch` [0.47, 0.53, 0.51]: the network now
  sees that stalling is close, where gen 2 saw it as a big loss. `w12_scratch` is the ladder candidate
  (`data/candidates/vnet_md_weather.json`).
- Dec 20, the first ladder games (ladder/RESULTS.md on main). The bot went 32-7 at `eng:800:cts`, with a 1541 rating,
  but only 12-7 above 1450. To review the losses, `tools/logs/fill_closed.js` makes a closed-sheet game reviewable:
  it adds |showteam| lines, ours from the team file and theirs as each Pokémon's likeliest set given everything it
  revealed (`harness/infer.js`, in hindsight). Reviewing our side of the 7 losses (1.5 s a turn) flagged:
  - a Ceruledge Ally Switch at 87% to win, into the Shadow Ball that KO'd it;
  - in two Kingambit-vs-Kingambit endgames, Protect and Iron Head over Kowtow Cleave (four verdicts of 9-22
    points);
  - two weather-war turns (Blizzard in sand, 11-12 points).
  Searched again from the review's position, the Kingambit endgame gives Kowtow Cleave a pure policy (p = 1.0,
  four runs out of four). The ladder games had no thinking logs, so the cause isn't confirmed. The likely one is
  the closed-sheet search's mixed policy across its guesses at the hidden sets, together with drawing the move from
  that mix (`SearchResult::pick`: every choice with at least 3% weight).
  - `$VGC_PICK` (spec `pick=`) now sets how the move is taken: `mix` (the draw, as before), `max` (the likeliest)
    or `br` (the choice worth most against the opponent's predicted play, `row_values`). Against Bo1 ladder
    players, who can't see our mix within a game, a draw only adds the search's noise. Against the mix at 150 ms,
    engine against engine, `max` was +30 (not significant).
  - The next ladder candidate is 2 s of search, the weather-aware M-D network and the M-D human policy
    (`eng:2000:cts:pv=2400:w=data/candidates/vnet_md_weather.json:h=data/candidates/human_policy_md.json`). In
    Showdown, closed sheets, held-out ladder teams, it beat the ladder player (`eng:800:cts`) 36-24 (60%, CI 47-71)
    with 0 errors. A spec with '|' runs a ladder A/B, one arm per game, and each game's JSON records `arm` and the
    engine's `thinking` for every decision.
  - `pick=max` against the draw: B + `pick=max` beat B 50-30 in Showdown (80 games, closed sheets, held-out ladder
    teams; 62.5%, CI 51.5-72.3, +89 Elo; 0 errors in 1,406 decisions). That is significant even against an engine
    opponent, which could in principle exploit a predictable player. The search's mix holds a few points of noise
    on dominated choices, and drawing from it plays them. The ladder's arm C is B + `pick=max`. Team preview keeps
    its draw unless `pvpick=max` (`$VGC_PICK_PREVIEW`), which is tested on its own.
  - The ladder client builds its player through `harness/players.js` and `harness/engine_player.js`, not
    `tools/engine_player.js` (sd_arena's). That player now takes the same A/B and settings syntax, and records
    `thinking`. It also runs `harness/infer.js` on closed sheets (Bayesian set inference from damage and speed),
    which sd_arena's player doesn't, so the sim tests understate the ladder player a little.
  - On a loaded machine, the search's first pass (every pair twice: rows × columns × guesses, about 55,000 turns
    with 4 guesses) can overrun a short budget: 1.2-1.6 s against 120 ms. At 2 s it fits.
  - Two variants of C, 80 games each against C in Showdown: `pick=br` (the choice worth most against the
    predicted play, instead of the likeliest) 39-41, and `pvpick=max` (the likeliest team preview too) 39-41.
    Neither helps; C stays as it is.
  - C's decision times through the ladder's own player (`harness/engine_player.js`, closed-sheet inference
    included), on a loaded machine: moves 2.0-2.2 s, team preview 2.6 s, all inside the 1-3 s window.
  - C with 8 guesses at the hidden sets (`d8`) instead of 4, 80 games against C in Showdown: 44-36 (55%, CI
    44-65, +35 Elo, -41 to +111). Not significant; C stays at 4 until a replication says otherwise.
  - C with common random numbers (`crn`: each cell's k-th sample of a pair draws the same dice across pairs), 80
    games against C: 39-41 (48.8%, CI 38-60). No gain in play, as the stability proxy (0.762 against 0.725 modal
    agreement) suggested; `VGC_CRN` stays off. The run had 4 choices Showdown rejected (of about 1,400; the harness
    asks again), with no logs kept to say why; none of the 39 ladder games had one.
  - The usage priors are Smogon's Reg M-C statistics blended with the Reg M-D teams at weight 0.6 n/(n+3), so even
    the commonest species keep 40% of the old format (Rillaboom's Assault Vest 50% against 83% in the M-D teams;
    Garchomp's moves differ by a total variation of 0.51). `tools/blend_real.py --cap 1.0` lets the M-D teams
    take over, and `--exclude` leaves the arena's test teams out (all 2,345 were in the priors' source). Both
    sides with test teams excluded, C with cap 1.0 against C with 0.6: 85-75 in 160 games (53.1%, CI 45-61, +22
    Elo, -32 to +75). Not significant alone; it goes into a combined candidate.
  - Which of the opponent's unseen Pokémon were brought. With closed sheets the engine guessed uniformly among the
    unrevealed entries. `bring` (`$VGC_BRING=1`) keeps the human preview model's distribution over the opponent's
    bring and leads from team preview and, at each move, conditions it on the actual leads and every entry seen
    (`info bring` shows the odds). `previewcheck` now also scores the back pair given the leads:

    | Preview model | Held-out Reg M-D previews (466) | Back pair top-1 | Back pair log loss |
    |---|---|---|---|
    | uniform (the engine until now) | | 16.7% | 1.792 |
    | per-species rates, fitted on Reg M-A/M-B | log loss 4.425 | 22.5% | 1.755 |
    | per-species rates, refitted on Reg M-D (22,685 previews) | 4.271 | 33.3% | 1.676 |
    | preview network, fitted on Reg M-A/M-B (the default) | 4.225 | 27.9% | 1.631 |
    | preview network, refitted on Reg M-D | **4.014** | **37.3%** | **1.517** |

    `data/candidates/human_policy_md_pv.json` is the M-D human policy with both refits (the preview search reads
    the rates; `bring` and the human bots read the network). The held-out games are the 400 `rev_games` left out
    of every Reg M-D fit.
    In play, against an opponent that brings and leads as the refitted network draws (the engine's search player,
    300 ms, human prior 0.9, `pv=h`, the same network: the best case for `bring`), 160 games, same seed and team
    pairs: C with the refitted policy and `bring` 101-59 (63.1%), C as it is 110-50 (68.8%). No gain, if anything
    a loss (the gap is about one standard error); neither goes to the ladder on its own.
  - Candidate D, everything that leaned positive or predicted better (8 guesses, M-D-only priors, the refitted
    preview policy with `bring` and `pn`), against C with priors that also leave the test teams out: 51-65 after
    116 of 320 games (44%), stopped there. With the `bring` test also pointing down, the preview-side changes stay
    out; the next candidate (E) is C with 8 guesses and the M-D-only priors.
  - Candidate E, C with 8 guesses and the M-D-only priors (test teams left out of both sides' priors), 320 games
    against C: 166-154 (51.9%, CI 46-57, +13 Elo, -25 to +51), with the legality fixes below: 0 fallbacks and 0
    rejected choices in 5,547 decisions. Pooled with the single tests (d8 44-36, priors 85-75) everything leans
    the same small way, but no test separates it from C. Engine against engine, C sits where these settings stop
    showing: the gains left there are under about 30 Elo, which takes over 1,000 games each to see.
  - Fallbacks and rejected choices in the Showdown arena (a few per 80 games): logged with `ENGINE_DEBUG=1`, every
    case was the engine choosing something the request didn't allow. A Choice-locked Dragapult mid-Phantom Force
    was offered switches: the position didn't read the tracker's `twoturnmove`. Disabled moves the sim didn't know
    about (Gigaton Hammer twice in a row, Fake Out after the first turn). And a test team's two-move Mega Alakazam
    was padded to four moves from usage. sd_arena's player then kept the legal slot and took the fallback
    player's other slot, which could make "switch 4, switch 4" (the rejections). Fixed: `twoturnmove` sets the
    charging move, our own sets are never padded, the engine drops any choice outside the state's per-slot
    `options` from its mix (`info masked`), and the merge never doubles a switch or a Mega. The ladder's player
    checks whole joint choices (no merge), but an illegal answer there also meant the heuristic's move for the
    turn, so the fix reaches the ladder through the engine binary.
  - Profile (callgrind, one 4 s search): turn simulation 46%, evaluation 40% (the network 23%, encoding and
    features most of the rest), one-time loading 11%. A `target-cpu=native` build makes the evaluation 19% faster
    and a whole turn about 5%: not worth giving up a portable binary now.
- Dec 20, ladder 1.1 (Stockvishy, A|C, 88 games, all with team S): 49-39. Arm A 22-19, arm C 27-20. Against players
  rated under 1400 we went 22-3; at 1400 and up, 27-36. What the games show:
  - Overconfident values. Our chosen move's value against the result: 0.6-0.7 won 41%, 0.7-0.8 56%, 0.8-0.9 70%,
    0.9-1.0 96%. Below 0.9 the engine thinks it is ahead by more than it is.
  - Repeat opponents. 42 distinct teams in 88 games. One team (Gengar, Incineroar, Kommo-o, Primarina, Raichu,
    Rillaboom) went 8-1 against us, a sand team 6-3, a Froslass/Heatran/Kingambit team 3-0. The engine met each
    as a stranger every time: same usage guesses for sets it had already seen, same human-average preview model.
  - Read. Our targeted moves went into a Protect 12.9% of the time on 1.0, 15.5% on arm A and 18.0% on arm C (the
    one with `pick=max`); theirs into ours 8-12%. Deterministic play gets read by people who meet it twice.
  - Loss review (the 39 losses, 1.5 s a decision, sheets filled in with what the game revealed): our side 114
    decisions, mean loss 0.024, 4 blunders of 0.15 or more; their side 184 decisions, mean 0.079. The engine
    flags their Protects most (16) and they won anyway: they knew what we would click.
- v1.2 (the owner: any change to v1.1's engine or weights is v1.2; v1.1 is the ladder's A|C from 1f312c4):
  - Per-opponent memory (`mem=FILE`, harness/opp_memory.js; local only, it holds real names). Keyed by the
    opponent's name and their six. It keeps each Pokémon's item, ability, Mega and moves as seen, how often each
    was brought, each lead pair, our own picks and the result, and the adaptive prior's last belief. Next time,
    infer.js starts from those sets (the Heatran that showed Heatranite is Heatranite from turn 1, not 52% Shuca
    Berry) and the bring odds from their counts.
  - Adaptive prior per game (`ad`): the engine binary keeps one belief per game id (`go ... game ID [belief P]`,
    `oppdid game ID A B`, `endgame ID`), so concurrent ladder games don't share a belief. With memory the belief
    starts where the last game against that player ended (0.8 of it, 0.2 of the 0.8 default).
  - Preview history: the client sends `oppPreview` (games, lead pairs and brought counts by preview index) and
    the preview search mixes the history's distribution into its model of their choice by n / (n + 3): after 3
    games half of it is what they did, after 9 three quarters.
  - Exploiter with argmax (`x:MS:OPP_MS[:max]` in `arena`): best response to a `pick=max` engine, to measure how
    much determinism costs against someone who knows the engine.
- Team head-to-heads with C on both sides (closed sheets, 160 games each against the same held-out ladder teams,
  seed 91): S 104-56 (65.0%, CI 57-72), the old sand team 100-60 (62.5%), floette-goodstuff 100-60, the new sand
  build 98-62 (61.3%). S stays. At search:20 over 22 holdout lists (440 games a team): old sand 0.661, S 0.643, new
  sand 0.614 (each +-0.045): the cheap player ranks them differently, inside its noise. bench/teams_rr/ has the
  round robins.
- Dec 20, evening: what the exploit queue and the archetype tests found (our sim, 40 ms, held-out ladder teams).
  - Against the exploiter that best-responds to the engine: `hp=0.9:max` 0.345, `hp=0.9:ad:max` 0.453,
    `hp=0.5:max` 0.458; drawing from the mix, 0.330 and with `ad` 0.492.
  - Against the human bots: `max` 0.950 (sampled) / 0.885 (its likeliest), `ad:max` 0.960 / 0.865, `hp=0.5:max`
    0.945 / 0.840.
  - Head to head: `ad:max` beats `max` 170-130 (+47 Elo). The equilibrium with no human prior (`hp=0:max`, the
    minimax style) beats `hp=0.9:max` 193-107 (+102) and the human bot 0.927.
  - Leaning on the human model wins against people who play like the model and loses to anyone who plays
    better. The adaptive prior gets most of both; it is in every v1.2 spec.
  - The human model predicts strong players better than weak ones (fresh M-D replays by the side's rating, top-1
    per Pokémon: under 1100 36.6%, 1100-1250 36.9%, 1250-1400 37.9%, 1400+ 40.6%; log loss 1.68 to 1.56). It
    isn't why the engine misjudges 1400+ players on the ladder, so there is no rating-split refit.
  - The newest replay fetch (19,829 games, 16,544 with both ratings) overlaps the training set almost entirely
    (14,347 of 14,997 games): no refit from it.
- Dec 21: Protect on the ladder, and scoring the engine against people's real replies.
  - 659 ladder games filled (our sheet known, the opponent's sets inferred: `tools/logs/fill_closed.js`) and
    ingested (4,239 turns); `logacts --score` with `LOGACTS_SIDES` scores one side.
  - The human model is calibrated on the ladder opponents' Protects: predicted 20.8%, chosen 21.5% against the
    engine, and by threat (under a 75% threat 11-15% predicted, 8-10% chosen; above it 24.2% and 27.0%).
  - The engine protects at 8.3% of slots where the model says people would at 21%; the pilots at 12.3%.
  - Selection: the foes the engine attacks had a predicted Protect chance of 18% and protected 33% of the time
    (all foes under that threat: 24% and 27%). Low HP: 24% predicted, 43% protected.
  - `offeval` (new): each setting searches each of our 3,007 ladder positions and its choice is valued (8
    simulations of the turn, then the evaluation) against the opponent's real choice. Against people's real
    replies, per turn, against `hp=0.9` at 40 ms:
    | Setting | Value | Difference (95%) | Attacks into a Protect | Our Protects |
    |---|---|---|---|---|
    | `hp=0.9` | 0.5703 | | 18.4% | 6.8% |
    | Protect shrink `sh=1` | 0.5712 | +0.0008 [-0.0007, +0.0023] | 18.6% | 6.6% |
    | Protect bonus `sb=0.02` | 0.5701 | -0.0003 [-0.0016, +0.0011] | 17.6% | 19.1% |
    | `hp=0.5` | 0.5736 | +0.0033 [-0.0001, +0.0066] | 18.4% | 9.9% |
    | `hp=0` (minimax) | 0.5608 | -0.0096 [-0.0140, -0.0051] | 19.6% | 15.9% |
  - So the Protect findings don't point to a fix: shrinking the model's Protect odds toward the base rate doesn't
    change whom the engine attacks, and protecting as often as people do is worth the same. The equilibrium with
    no human prior is clearly worse against real people (as the minimax style's ladder record says); a lighter
    prior than 0.9 may be better. The arena's protect bonus is also neutral (+7, -9, +23 Elo at 0.01, 0.02, 0.04).
  - The prior-weight sweep (same positions, a second run): against `hp=0.9`, `hp=0.8` +0.0002, `hp=0.7` +0.0004,
    `hp=0.5` -0.0010, `hp=0.3` -0.0039 [-0.0079, +0.0001], `hp=0.5:sh=1` -0.0014. The first run's +0.0033 for
    `hp=0.5` was noise (time-based search differs run to run). Flat from 0.5 to 0.9, worse below: v1.2's 0.9
    stays, and nothing here makes a v1.3.
- Dec 21, v1.3 (the owner: work from here on is v1.3, built from what v1.1 and v1.2 showed).
  - `logcheck` (new): plays each logged turn's real choices through the sim 48 times and flags a turn when a
    Pokémon's HP at the next turn is outside every sample's (by 7 points); the moves of flagged turns point at the
    fault. On the 659 ladder games, 69.5% of the checkable turns were flagged at first; three bugs later, 7.5%,
    the rest mostly the opponents' guessed sets.
    - `ingest.js` read a player's own downloaded log (that side's HP as points, 130/150) as percentages (130%).
    - `ingest.js` mapped every forme to its line's base: Ninetales-Alola became a Fire-type Ninetales, Rotom-Wash
      Rotom, Indeedee-F Indeedee (66 formes). A third of the M-D training positions hold one (Indeedee-F,
      Ninetales-Alola, Arcanine-Hisui, the Tatsugiri, Basculegion-F, Sinistcha-Masterpiece...). Live play read
      them right (`harness/state.js`); the training data, the reviews and the App's review did not.
    - `position::from_json` gave a Mega the state's ability, which for an opponent can be the one it revealed
      before Mega Evolving (Intimidate on switch-in, then Mega Salamence: its Hyper Voice stayed Normal). This
      one is in live play. A Mega's ability is now always one of the Mega's; other in-battle formes
      (Palafin-Hero, Mimikyu-Busted) are restored too.
  - Next for v1.3: the human model and the value net retrained on the re-ingested data; the search looking to
    the end of the battle (the persistent SM-MCTS tree, `t=99`, the value net only where the tree stops), as a
    chess engine does, instead of two turns.
  - Why the lookahead tree was never on (the owner asked). The persistent SM-MCTS tree below the root's pairs
    (`t=N`) was built on Dec 17 and measured engine against engine only: `t=3` went 56-44 at 150 ms, 45-55 at
    600 ms and 489-511 at 40 ms, and 160 ms against 40 ms of the same search went 504-496. So v1.0 to v1.2 kept
    the two-turn lookahead (one turn simulated, a matrix game over the next) and spent the effort on the value
    net and the human model. Engine-against-engine near equilibrium is the arena's blind spot. It can't show
    what depth is worth against people who misplay over several turns (snow stalls, Trick Room and Tailwind
    turns, Kingambit endgames).
  - Retrained on the forme-fixed records (`data/candidates/human_policy_v13.json`, `vnet_v13.json`). The human
    model: held-out M-D log loss 1.6748 against v1.2's 1.6772, the ladder opponents' choices 1.6354 against
    1.6374, top-1 38.6% against 38.2%. The value net, from scratch on the same data as `w12_scratch`: held-out M-D
    log loss 0.4475 against 0.4496 (accuracy 77.8% against 77.5%). Both are small, consistent gains.
  - How deep the tree reaches (`VGC_TREE_DEBUG`). Each pair the root's equilibrium plays gets about 4-10 visits
    at 300 ms, so the trees reach 2-3 turns past the root. At 2 s they reach 4-5 turns. From about turn 6 on at
    2 s, the trees do reach the battle's end. On turn 1 at 300 ms there is no lookahead at all: the first pass
    over every pair (10,752 on one turn 1) uses the whole budget. A deeper node starts from uniform play (regret
    matching with no regrets yet), so with a few visits a deep line is played nearly at random. `tp=X` (new)
    starts each node from the human model's policy for both sides instead, with a weight of X visits.
  - Arena, 300 ms, held-out ladder teams, against the same search without the tree: `t=99` 148-152, `t=99` with
    80% of the time looking ahead 150-150, `t=8` 159-141 (+21, CI -18 to +60). Together, 457-443: no
    difference engine against engine, as on Dec 17.
  - `offeval --judge play:SPEC` (new) judges each choice against the opponent's real one by playing the game to
    its end with two engine players. The one-turn judge favours one-turn search by construction, so it can't
    judge depth.
  - Where the ladder games are won (`tools/turn_gain.py`, new): every turn of our 1,132 filled ladder games valued
    for our side by the v1.3 network. A turn's gain is the next turn's value minus its own. The network is fit on
    human games, so against a typical player of its data the gains average zero. "Play" is the result minus the
    turn-1 value (where preview and leads left us):
    | Version | Games | Turn-1 value | Won | Play | Turn 1 | Turn 2 | Turn 3 | Turn 4 |
    |---|---|---|---|---|---|---|---|---|
    | v1.1 | 326 | 0.513 | 0.503 | -0.010 | +0.008 ±0.022 | -0.010 ±0.021 | +0.003 | +0.003 |
    | v1.2 | 371 | 0.558 | 0.655 | +0.097 | +0.002 ±0.019 | +0.038 ±0.019 | +0.018 | +0.021 |
    | pilots | 396 | 0.526 | 0.331 | -0.195 | -0.076 ±0.019 | -0.042 ±0.018 | -0.030 | -0.050 |
    v1.2's previews and leads start it 6 points ahead, and its play adds 10, most of it on turns 2-4. On turn 1
    the engine only matches people (five of six v1.2 styles slightly negative). That is the turn where people play
    their prepared opening and the engine knows least about their sets. The pilots lose 7.6 points there. The
    ratings differ between versions (v1.2 played lower at first), so compare turns within a version, not across.
  - The human model on turn 1 over-predicts Protect: 19.4% predicted, 15.2% chosen by our ladder opponents, and
    19.6% against 16.6% in the held-out M-D games (later turns calibrated: 20.6% against 20.6%). Foes we attacked
    on turn 1 at a 75%+ threat protected 14.6% against 23.0% predicted. The model has a `turn1_protect` feature
    (+0.24); the bias comes from the full model (embeddings and pair terms). Earlier sweeps found a shift of this
    size in the model's Protect odds worth nothing against real replies, so it isn't the next fix.
  - Our ladder opponents in the human model (`data/candidates/human_policy_v13l.json`). The 1,132 filled ladder
    games split by game, 80/20 (236 held-out games, 2,378 opponent choices). The v1.3 model refit with the 80%'s
    opponent choices added (×4) to the M-D data. On the held-out ladder games: log loss 1.6011 against v1.3's
    1.6196 and v1.2's 1.6230, top-1 39.4% against 38.5% and 37.9%. On the held-out M-D games it is no worse
    (1.6735 against 1.6748). The people we meet differ from the Bo3 replays' players, and the model learns that
    from a thousand games. Whether it plays better is `offeval`'s question, on the held-out games (`hm=PATH`, new:
    a player's or a setting's own human model).
  - The value net fine-tuned the same way (`vnet_v13` plus the ladder positions ×10, 2 epochs) is no better on the
    held-out ladder positions (0.4374 against 0.4406 for `vnet_v13` and 0.4379 for v1.2's, ±0.01 on 1,553) and
    worse on the M-D test (0.4524 against 0.4475). Not kept.
  - Deeper search against people's real replies, judged by playouts to the end (`offeval --judge
    play:search:20:hp=0.9:max`, 1,500 ladder positions, 300 ms, 8 playouts per choice), against the two-turn
    lookahead:
    | Setting | Value | Difference (95%) | Our Protects |
    |---|---|---|---|
    | two-turn lookahead (v1.2) | 0.5273 | | 6.3% |
    | tree to the end, `t=99` | 0.5271 | -0.0003 [-0.0090, +0.0085] | 10.7% |
    | `t=99`, 80% of the time looking ahead | 0.5273 | +0.0000 [-0.0081, +0.0081] | 10.6% |
    | no lookahead (one turn, `d=0`) | 0.5230 | -0.0043 [-0.0119, +0.0032] | 7.8% |
    The tree to the battle's end plays as well as two turns, against people too. It protects more (closer to
    people's 21%), at no gain. The human model as the tree's prior is no better engine against engine either:
    `tp=10` 148-152, `tp=30` 143-157 (300 ms, 300 games each).
  - So, to the owner's question: the lookahead was not what held v1.1 and v1.2 back. At ladder budgets the tree
    reaches 2-5 turns, and the end only in endgames. Every test so far finds that depth adds nothing: engine
    against engine (4 arenas, 1,100 games), and against real replies judged to the game's end. The value net
    already answers "who wins from here" about as well as a few more turns of search do. The gains are in what
    the search is fed: the human model (ladder opponents: log loss 1.601 against 1.623), the turn-1 opening, and
    the teams (`turn_gain.py`). The tree stays available (`t=N`, `tp=X`) and costs nothing when off. With 10x
    the compute (a native multi-threaded ladder player), depth should be tested again.
  - Endgames are where depth pays (in v1.3, the owner's call). The same playout judge on ladder positions with five or fewer
    Pokémon left in all (`end_rec`: 2,968 positions, 1,950 of them ours), against the two-turn lookahead:
    | Run | Positions | Two-turn lookahead | Tree to the end, `t=99` | Difference (95%) |
    |---|---|---|---|---|
    | 8 playouts per choice | 1,500 | 0.5136 | 0.5222 | +0.0086 [+0.0010, +0.0161] |
    | 16 playouts per choice | 1,950 | 0.4926 | 0.4985 | +0.0058 [+0.0006, +0.0110] |
    Over whole games the tree's choices were no better; in endgames, where it reaches the battle's end at 300 ms,
    they are, against people's real replies. It protects twice as often there (14% of slots against 7%). The
    ladder binary had the tree hard off (`engine.rs`); `te=N` (search, arena and harness spec; `$VGC_TREE_END`)
    now turns it on once N or fewer Pokémon are left. Engine against engine it is level, as depth always was:
    `te=5` 296-304 (600 games, 300 ms). At about two endgame decisions a game and +0.006 each, it is worth
    roughly one point of win rate against people: small, and the first measured gain from search since v1.2.
    One band further up, six or seven Pokémon left (`mid_rec`, 1,621 of our positions, 16 playouts), the tree is no
    better: 0.5034 against 0.5064, -0.0030 [-0.0112, +0.0052]. So the threshold stays at five (`te=6` was also
    289-311 engine against engine).
  - Turn 1: time pays up to the ladder's 2 s, not past it. Ten times the time on our first move of the game (`t1_rec`, 909 of our turn-1
    positions from the ladder, 16 playouts to the end against the real reply): 300 ms 0.5615, 3 s 0.5793,
    **+0.0177 [+0.0056, +0.0299]**, three times the endgame tree's gain per decision. But the ladder already thinks
    2 s a move, and past that it flattens: 2 s 0.5720, 8 s 0.5766, +0.0046 [-0.0054, +0.0146] on the same 909
    positions. Most of the gain is already in hand by 2 s. Getting more would mean pondering at team preview or
    more threads per battle; at under half a point of win rate at best, that isn't worth the code or the ladder
    machine's cores (4, shared by 4-6 battles and the integrator's builds). Not built.
  - The human model retrained on v1.2's whole campaign (Dec 21, after the turn-1 tests): 2,549 ladder games, twice
    v1.3's, the same settings and the same hash split, so v1.3's validated model (`human_policy_v13l.json`) never saw
    the 532 held-out games either. It predicts them better: log loss 1.5989 against 1.6127, top-1 39.5% against
    38.8% (5,572 choices; no worse on the review set, 1.6712 against 1.6735). It doesn't play better: on our 2,491
    positions in those games, judged against the real reply with playouts to the end, 0.5051 against 0.5069,
    -0.0018 [-0.0068, +0.0032]. A better guess at what people do no longer moves the engine's choice: the choices
    it changes are near-ties. Not shipped; no v1.4. (Recipe: `lad5/build.sh` and `fit.sh` in the session cache;
    the Taoka and Garchomp-Z lists from `teams/added/` need their `#` lines stripped for `fill_closed.js`.)
  - Play styles can't be told apart offline (Dec 21, the new `st=` option): the five styles' picks on 2,000 of our
    ladder positions, each judged against the real reply with 20 playouts to the end (300 ms a move): greedy 0.4988,
    aggressive 0.4946 (-0.0042 [-0.0096, +0.0012]), cautious +0.0002, lookahead -0.0004, minimax +0.0057
    [-0.0049, +0.0164]. None differs from greedy, and aggressive, first on the ladder with v1.3's Floette (109-91
    against greedy's 102-98), comes out last here. The ladder's own gap is about one standard deviation of a
    200-game record (±7 wins). So no style is shown better than another, on either test, and there is nothing to tune
    a stronger aggressive against: the offline test is blind to what styles change (they pick among near-ties of the
    search's own values), and the ladder needs far more games per style to separate them. No new version. Styles stay a
    per-team choice from the ladder's settled ratings (`STYLES.md`).
  - The Indeedee-F hole is a matchup, not a misplay (Dec 21, 3,188 ladder games). Against opponents who brought
    Indeedee-F, our engine versions won 20 games fewer than their ratings predicted in 168 (z about -3, after our
    +3 a hundred everywhere while climbing), on every team and version. 75 of those games are one repeat opponent
    (Mega Charizard Y, Mega Metagross, Regidrago, Sneasler, Indeedee-F, Whimsicott), 26-49 against us: Indeedee's
    Psychic Terrain stops Fake Out, Follow Me draws the single-target hits, and a full-HP Life Orb Regidrago's
    Dragon Energy takes both our leads. The sim does Follow Me and Psychic Terrain as Showdown does. The human model
    under-predicts Indeedee's Follow Me (35% against 45% on all our opponents' choices, 36% against 43% held out,
    `logacts` with `LOGACTS_CALIB`), but a better human model didn't play better (the retrain above). With that
    team rebuilt from its logs, the engine on both sides (200 ms, `teameval` games=120): Raichu-Y + Staraptor
    Tailwind 0.82, Tyranitar Sand 0.68, Gardevoir Trick Room 0.67, Froslass Veil 0.66, Salamence/Kingambit 0.46,
    Raichu-Y/Salamence 0.43, **Floette Goodstuff 0.36, Team S 0.35**, Team A 0.28, Team B 0.17, Team A-Volcarona 0.11.
    Floette's 0.36 is its ladder record against that player: the engine plays the matchup as the engine would. With
    the human model playing their side instead, Floette wins 0.85: that player plays like the engine, not like the
    average ladder player the human prior describes. The fix is in the teams (and the bring-four at preview), not
    in the search.
- Dec 21 (see Dec 22: the turns `review` leaves out make the "won" columns too high), the review against real results (v1.3's ladder games, `review ms=600 threads=2 --json`, both sides of
  every turn). Two samples: the 547 games against opponents rated 1,650 or more (3,817 turns; we won 42.7%), and 436
  against opponents under 1,450 (2,983 turns; we won 68.8%). The engine's win chance at each turn (the review's value
  of the position for our side) against the game's result:

  | Predicted | Won, opponents 1,650+ | Won, opponents under 1,450 |
  |---|---|---|
  | 0.3-0.4 | 0.24 (296 turns) | 0.46 (162) |
  | 0.4-0.5 | 0.39 (345) | 0.55 (224) |
  | 0.5-0.6 | 0.46 (343) | 0.59 (244) |
  | 0.6-0.7 | 0.52 (363) | 0.71 (294) |
  | 0.7-0.8 | 0.63 (252) | 0.80 (325) |
  | turn 1, mean | 0.494 predicted, 0.427 won | 0.610 predicted, 0.684 won |

  The value is pinned to an average opponent: about 10 points too high against strong players in the middle bins,
  5 to 10 too low against weak ones. The value net learned from self-play and the average human game; it has no
  input for who the opponent is.
  - **Corrected the same day.** This entry first said that the opponents' Protects and switches aren't the mistakes
    the review calls them (people reading an engine that attacks the obvious target), and that review losses under 15
    points are mostly noise. Both were wrong. The test compared the opponent's loss with the next change in *our*
    value, and our value is our best choice against the human prior, so people's usual mistakes were already in it;
    and part of the gap was the bug below. Against the game's result instead (the side's own value before the turn,
    983 games, 95% intervals by game), compared with the same players' turns under 3 points:

    | Review's loss | A person's turns | Called | Followed in the result |
    |---|---|---|---|
    | 3-7 | 734 | -4.4 | -4.7 [-8.1, -1.2] |
    | 7-15 | 840 | -10.0 | -6.3 [-9.8, -3.0] |
    | 15-30 | 652 | -20.5 | -10.9 [-15.3, -7.1] |
    | 30+ | 249 | -40.0 | -22.7 [-30.2, -16.1] |

    So a called loss is real, at about 56% of its size [43%, 70%] (attacks 76%, Protects 53%, switches 44%, with
    overlapping intervals). The engine's own turns: 69% [42%, 91%], though its 7-15 point ones don't show (-1.0
    [-5.3, +3.0], 630 turns). The review's 3 / 7 / 15 thresholds stand.
- Dec 21, **three things the engine's positions left out** (CODE, changes decisions: v1.4's, not v1.3's; found by
  `paircheck`, new: it values the two choices really played and compares that with the next turn's position). After a
  Protect the next position was 5.1 points better for the protecting side than the simulated turn said, relative to
  an attack, for us and for them alike (1,994 games), with HP and the Protect counter matching. The cause:
  - The state never sent a Pokémon's **last move**. The evaluation's `protect_ready` reads it, so every logged
    position called Protect ready the turn after one, where a simulated position doesn't. The value net was trained
    on both kinds (human games one way, self-play the other).
  - For the same reason the search called **Encore** useless at the root, for both sides (`slot_useless` drops it
    when the target has no last move): v1.3 never sees an Encore coming this turn, nor plays one. In the ladder
    logs v1.0 and v1.2 made 903 Ninetales moves with Team S, whose Ninetales carries Encore, and none was Encore. (No
    sign it cost games against Encore teams: opponents with Whimsicott and no Indeedee-F are at expectation, 107-126,
    +0.7 ±14.5; v1.3's two teams carry no Encore.)
  - A **Choice item** the tracker doesn't know of yet (guessed, or from an open sheet) didn't lock its user: of
    2,010 turns after a Choice user moved, 10 had the lock. The engine took a locked Choice Scarf Basculegion for one
    free to use any move.
  `harness/tracker.js` now sends `lastmove` (checked against Showdown's own state in `tracker.test.js`), and
  `position.rs` locks a Choice item's user to it. With both, the gap is gone: Protect against attack +0.2 points
  [-0.3, +0.9] for us, -0.0 [-0.5, +0.5] for them, and the same for switches. Next: the value net and the human model
  (whose `repeat_move` input was always 0 in training) refit on re-ingested records, then judged against real replies.
- Dec 21, **team preview can't see Tailwind, but showing it doesn't win games (yet)** (a lead from the Teams agent). The two-Mega team is 1-12 against Mega
  Gardevoir + Talonflame leads, nearly all from the same six, which led that pair in all 14 v1.3 games (one player,
  by the integrator's records). Gale Wings Tailwind,
  then Hyper Voice takes Dragapult and Mega Garchomp-Z before they move; the engine led those two into it six times.
  The search isn't at fault: in five of those games it has the opponent at 93-99% at turn 1. Preview is. It scores
  each pairing with greedy playouts of 3 turns, and the greedy player gives every status move 0.05, so there is no
  Tailwind, Trick Room, Protect or redirection in it (nor can the opponent memory help: it changes how likely a lead
  is, not what it's worth).
  - `leadcheck` (new) scores estimates of a pairing against games played to the end from it (`search:20` on both
    sides). Our two-Mega team into that lead pair, 55 random pairings of fours: truth 0.38, preview's playouts 0.51
    (correlation 0.41), a short turn-1 search 0.45 (0.65). Dragapult + Garchomp: truth 0.00, preview 0.56 (2
    pairings); Floette + Rillaboom: 0.67 and 0.39 (5).
  - Random pairings of our 11 ladder teams (69): preview's playouts correlate 0.26 with the truth, the turn-1 search
    0.45 (+0.20 [-0.06, +0.43], not settled). `player::quick_value`, the turn's matrix game over reduced candidates,
    costs about a tenth of that search; a bigger sample with it is running. If it holds, the plan is a second stage
    in `preview_search`: the likely cells re-scored with it, judged in games against v1.3's preview.
  - **Built, and it doesn't pay.** `$VGC_PREVIEW_T1=W[/SHARE]` (player spec `t1=`): the last SHARE of preview's time
    re-scores the pairings that matter with `quick_value`, W of the value theirs. Against the Gardevoir + Talonflame
    six it stops leading Dragapult + Garchomp (v1.3's preview: 91% and 21% of the mix in two runs; with the look, not
    once in four). Over 38 teams (ours and 27 tournament lists), against an opponent who previews as people do
    (`search:20:hp=0.9:max`, `p=2400`, 800 games each, same teams and seeds):

    | Preview | Score against `pv=h` |
    |---|---|
    | v1.3's | 0.610 [0.576, 0.643] |
    | `t1=0.5/0.6` | 0.598 [0.563, 0.631] |
    | `t1=0.8/0.6` | 0.598 [0.563, 0.631] |

    So it stays off. A better guess at single pairings didn't make better picks across teams: one reason may be that
    the looks take 60% of the time from the playouts, on a loaded machine. Untested: more preview time, and the look
    only against a repeat opponent whose lead we know.
- Dec 22, **the models refit on the corrected records** (last move, Choice lock, Unburden; `vnet_v14.json`,
  `human_policy_v14.json`; the v1.3 recipes, the human model with 80% of 3,883 ladder games).
  - Human model, on opponents' choices in 401 held-out v1.3 ladder games: log loss 1.5306 against v1.3's 1.5916, a
    slot's move 41.7% against 37.6%, both slots' 22.0% against 17.8%. On held-out Reg M-D Bo3 games: 1.6326 against
    1.6699, 38.3% against 36.4%. The largest step the human model has made; earlier refits moved the log loss by
    0.02. Two things changed at once: `repeat_move` now has data, and there are 3,100 ladder games in the fit instead
    of 1,132. Better prediction hasn't always played better, so the match below decides.
  - Value net: 0.4459 against 0.4482 on the corrected Reg M-D test (2,564 positions): the same, within noise.
- Dec 22, **v1.4's candidate against v1.3** (the record fixes, the desktop project's two patches and both refit
  models; the ladder player, closed sheets, 600 ms a move, our 11 ladder teams, Showdown's sim): 313-287, 52.2%
  [48.2, 56.1], +15 Elo [-13, +43], no fallbacks, errors or timeouts. Not proven stronger. The opponent is our own
  engine, so this can't show what a better model of people is worth: next, Team S (whose Encore v1.3 can't click)
  with either engine, and both versions' choices against real opponents' replies on 401 held-out ladder games.
  - Team S with either engine against v1.3 playing the pool (300 games each, the same teams and seeds): v1.4 177-123
    (59.0%), v1.3 163-137 (54.3%); paired, +4.7 points [-2.4, +11.7]. Its Ninetales used Encore 71 times in 644
    moves, against 4 in 551. Both tests lean v1.4's way (z 1.1 and 1.3); together they still aren't proof.
  - Both versions' models on our 1,923 positions in 401 held-out v1.3 ladder games, judged against the opponents'
    real replies (`offeval`, 300 ms, `--judge play:quick --k 16`; both on the fixed code and records, so this is the
    refits alone): v1.3's 0.4825; the new human model with v1.3's value net 0.4804 (-0.0021 [-0.0061, +0.0019]); both
    new models 0.4838 (+0.0014 [-0.0041, +0.0068]). Flat: predicting people four points better doesn't choose better
    moves. What v1.4 gains, if anything, is the fixes'.
  - **v1.4 as proposed**: this code with `eng:2000:cts:pv=2400:w=data/candidates/vnet_v14.json:`
    `h=data/candidates/human_policy_v14.json:ad:mem=FILE:pick=max:style=X:te=5`. The engine and harness both
    changed: freeze them together. Preview's turn-1 look is in the code and off. The matches above were played by
    e229b653's code; since then only that switch and the id line. 20 games of the final build with the ladder's player
    (1 s a move, a fresh memory file): no fallbacks, errors or timeouts. It fixes real bugs, leans ahead in both
    matches and isn't proven stronger. The owner's decision (Dec 22): "yes, start v1.4 after The Martyrs". Frozen
    at d26eae8d, it replaces v1.3 from the qualifier after that team's runs.
  - What the harness sends and `position.rs` ignores, over v1.3's 14,354 logged positions: only Slow Start (two
    Pokémon). That kind of bug is used up in these records.
- Dec 22, **the opponent's six is an opening book** (4,128 ladder games of v1.1 to v1.3, each predicted only from the
  games before it).
  - We have met only 361 different sixes; in 72% of v1.2's and v1.3's games the six had been met ten times or more. A
    six met again is the same sheet: items match 99.7% of the time (5,305) and moves 99.8% (19,349). One game against
    a six is worth its open team sheet.
  - The opponent's lead pair, over 3,321 games (chance: log loss 2.71, 6.7% right):

    | Predicted by | Log loss | Right |
    |---|---|---|
    | the human model's rates (what preview uses) | 2.681 | 11.6% |
    | its preview network | 2.648 | 11.7% |
    | the six's past leads, recent games counting more (0.9 a game) | 1.707 | 49.9% |
    | the same, plus what it led against this team of ours | 1.617 | 54.0% |

    On v1.3's games: 2.671 and 11.8% against 1.413 and 59.7%.
  - **The live memory already had most of it** (the integrator's counts over v1.3's 2,878 games, from the unredacted
    records). v1.3 met only 139 players, with 300 name-and-six pairs. When a game started, the memory held 0 games of
    that pair in 6.7%, 1-2 in 6.8%, 3-9 in 12.5% and 10 or more in 73.9%; by the six alone, any name, 5.0, 5.3, 9.6
    and 80.1%. A book keyed by the six would lift only 2.9% of games to 3 or more. So the room is in how preview uses
    what it knows: every past game counts the same there (for sixes seen ten times or more, log loss 1.64 with nearly
    equal weights against 1.48 with 0.9 a game and 1.38 with our team counted too), and the pairings' values are the
    greedy playouts'. The Gardevoir + Talonflame six is one player, met 18 times in v1.3: the engine knew the lead.
  - It also means our ladder record is against a few people who know the bot, not against the ladder at large.
  - `previeweval` (new) scores preview settings against what opponents really brought: real previews from the ladder,
    each setting's pick played out against their real four. 400 of v1.3's previews, `--judge quick --k 12`, against
    preview with no history (`h=0`, 0.4850):

    | Setting | Value | Difference (95%) |
    |---|---|---|
    | history (`h=1`; recent games counting more, which the live memory doesn't do) | 0.4962 | +0.0112 [-0.0096, +0.0321] |
    | history, turn-1 look, the same 2.4 s | 0.4800 | -0.0050 [-0.0299, +0.0199] |
    | history, turn-1 look for 80% of 8 s | **0.5302** | **+0.0452 [+0.0222, +0.0682]** |

    The judge there plays turn 1 by the same small matrix game the look uses, and the last setting also has more time.
    **Confirmed** on 500 fresh previews with the search as judge (`search:20:hp=0.9:max`, `--k 4`), all with the
    recent-games history:

    | Setting | Value | Difference (95%) |
    |---|---|---|
    | 2.4 s, no look | 0.5055 | |
    | 8 s, no look | 0.5185 | +0.0130 [-0.0141, +0.0401] |
    | 8 s, turn-1 look for 80% of it | **0.5475** | **+0.0420 [+0.0117, +0.0723]** |

    The whole change is worth about 4 points of win chance in both runs. How much of it is the look rather than the time
    isn't settled: look against 8 s without it, +0.0290 [-0.0022, +0.0602]. What this can't show: the opponents' picks
    are fixed, so it doesn't count them adapting to better leads of ours, and both sheets are known, as they are for a
    six met before (by the integrator's counts, 90% of v1.3's games met a six seen at least three times).
  - The memory's weights: **`mw=D/S`** in the harness player's spec (off by default; `opp_memory.js`'s `weighted`). An
    earlier game counts D for each game since, and S times as much if we had the team we have now; the memory now keeps
    each entry's last 60 games for it (older files work, their games counting as old ones). Through the preview
    search's own mix, on the leads of 1,994 v1.3 games (by the six alone, each from the games before it): every game
    equal, as v1.3 and v1.4 have it, log loss 1.756 and 46.4% right; `0.9/1` 1.679 and 55.5%; `0.9/4` **1.433 and
    59.3%** (-0.323 ±0.028); 0.8 to 0.98 with 4 are all within 0.04 of it. **It doesn't by itself pick better
    fours**: on another 500 fresh previews, same judge, against v1.3's preview exactly (flat memory, 2.4 s, 0.5105):

    | Setting | Value | Difference (95%) |
    |---|---|---|
    | `mw=0.9/4`, 2.4 s | 0.4960 | -0.0145 [-0.0464, +0.0174] |
    | `mw=0.9/4`, turn-1 look for 70% of 3.5 s | 0.5345 | +0.0240 [-0.0095, +0.0575] |
    | `mw=0.9/4`, turn-1 look for 80% of 8 s | **0.5805** | **+0.0700 [+0.0360, +0.1040]** |

    So knowing the reply better is worth nothing while the pairings' values are the greedy playouts', and the third run
    of the 8 s look is the third to gain (+4.5, +4.2, +7.0 points; the two halves of this one +3.6 and +10.4, each
    ±4.8). The time matters: 8 s beats 3.5 s by 4.6 ±2.6.
    Three more settings on the same 500 previews:

    | Setting | Value | Against `mw=0.9/4`, look, 8 s (0.5805) |
    |---|---|---|
    | `mw=0.9/4`, 8 s, no look | 0.5215 | -5.9 points [-9.5, -2.3] |
    | flat memory, look for 80% of 8 s | 0.5200 | -6.0 [-9.0, -3.1] |
    | `mw=0.9/4`, look for 80% of 16 s | 0.5510 | -2.9 [-5.4, -0.5] |

    So the gain is the look's, not only the time's (+2.9 and +5.9 in the two runs that compared them, about +4 pooled).
    16 s is no better, so 8 s it is. That twice the time should do *worse* is hard to believe, which says the 0.5805 is
    partly luck: it is also the best of seven settings on one sample. Take +4 to +5 as the size of the change, not +7.
    The look with the flat memory gained only +0.9 [-2.0, +3.9] over v1.3's preview, and every other look test used the
    recent-games history, so the look goes with `mw=0.9/4`. That rests on this one lucky sample, so it is queued again
    on fresh previews: v1.4's preview against the 8 s look with each memory.
  - The look in full games, against v1.4 (600 in Showdown's sim, 600 ms a move, closed sheets, no opponent memory):
    305-295, 50.8% [46.8, 54.8]. So no harm, and no gain where the opponent is the engine itself with no history: the
    gain above is against people's real picks. 38 decisions there ran past 5.6 s, 33 of them v1.4's (which side got
    them isn't explained), nearly all while a compile and another test ran beside it; without the 31 games they were in
    it is 289-280. A turn-1 decision needs 1 to 1.5 s of processor time whatever its limit (every pair is sampled at
    least once), so on a crowded machine a 600 ms limit means little; the ladder's 2 s covers it.
- Dec 22, **where the win chance is off: v1.4's 1,401 ladder games of the qualifier so far** (`review --values`, new: each
  side's win chance before every turn; 300 ms, both teams known; 10,133 turns, 1,395 games; intervals by game).
  - **`review` alone gives the wrong answer here.** It needs the log to show what we chose, so it leaves out turns where a
    Pokémon of ours fainted or was stopped before it moved: 2,910 of 10,185, and we won 40% of those games against 59% of
    the rest. On the reviewed turns alone the engine looks right (-1.4 points ±1.9). The table of Dec 21 below (547 games
    against 1,650+) has the same fault; its gap against strong players is, if anything, too small.
  - On every turn: predicted 0.581, won 0.532, **4.9 points too high (±1.8)**: 5 to 6.5 on turns 1 to 6, 2 to 3 from turn 8.
    So long games aren't a weakness of their own. In the middle (0.5 to 0.8) it's 7 to 11 too high.
  - By opponent: under 1,500 none or the other way, 1,600 and up 7 to 9 points. The value and the human model stand for an
    average player.
  - **By Pokémon, only what shows up twice counts**: the same on 3,839 other ladder games (v1.0 to v1.3, turns 1 and 3, 200 ms;
    8 points too high overall). Opponents who bring **Indeedee-F: 17 points too high there (±5) and 17 here (±8)**, over at
    least five different teams, with or without Whimsicott, in the lead or behind; about 7% of games. The rain team of
    Pelipper, Golisopod, Archaludon, Basculegion and Charizard or Gardevoir: 15 and 16. Golisopod, our Froslass and
    our Regieleki stood out in one set only. Next: what the evaluation misses with Indeedee (Psychic Terrain, Follow Me,
    Psychic Seed with Unburden Sneasler).
- Dec 22, **which two a regular has in the back, from the leads they show** (`bk`, `opp_memory.js` `backs`, `backs` in the
  state; off by default, not in v1.5). Until now memory gave each Pokémon's overall rate of being brought, and the
  engine drew the unseen two one after the other from those, so even a pair known at 70% was drawn about 38% of the time.
  Now whole pairs are weighed by the earlier games: fully with the same leads, 0.15 with one of them, 0.05 with neither,
  0.93 for each game since, eight times as much with our team of now; and the engine draws whole pairs.
  - On 7,502 ladder games, 6,725 with both back Pokémon seen, first tuned on the earlier half, on the 3,363 later ones: the
    true pair got a chance of 0.30 before and 0.51 now, the likeliest pair was right 46% and 64% of the time, log loss 1.417
    to 0.997 (gain [0.394, 0.447]). Met 1-9 times: 1.462 to 1.272; new sixes: no change. (Published names are hidden, so
    this goes by the six alone; the ladder's memory also knows the name.) The final weights are slightly better still.
  - Is it worth anything in play? `offeval` has a new setting for it, `cl=NAME`: the engine searches what the player knew
    at the time (closed sheets, the memory of the games before) and is judged against the true four and the real reply.
    2,500 positions of turns 1 to 3 (v1.2 and v1.3 games of Dec 21, 300 ms, `play:quick`, 12 samples):

    | The engine knows | Value | Against today's guesses (95%) |
    |---|---|---|
    | today's guesses | 0.4861 | |
    | `bk` | 0.4880 | +0.0019 [-0.0030, +0.0069] |
    | the true back two, sets still guessed | 0.4908 | +0.0047 [-0.0006, +0.0100] |
    | everything | 0.4960 | +0.0099 [+0.0032, +0.0166] |

    **Everything hidden costs about 1 point of win chance a turn, the back two about half of it**, and `bk` recovers some
    of that half: too little to measure on its own. It waits for the next version as a change that is likelier right
    than wrong, not as a reason for one. Better guesses at hidden information have little left to give; what the
    opponent will *do* (openings +2.5 points on turn 1) and preview (+5.8) are worth several times more.
- Dec 22, **v1.5 against v1.4: 219-181 over 400 games, 54.75% [49.9, 59.6], about +33 Elo [-1, +67].** Both exactly
  as they run on the ladder (closed sheets, 2 s a move, `greedy`, each learning the other in its own memory), our own 11
  teams, sides and teams swapped in pairs, our teams taken out of v1.5's team file. Two independent halves: 112-88 and
  107-93. No fallback, rejection, timeout or crash in 7,499 decisions. The number of games was set at 400 before the
  start. The interval just touches even, so this alone doesn't prove it; each part was also measured better on real
  ladder replies. What the match can't show: the opponent here is another engine with 11 teams, not the ladder.
  - **Spec**: `eng:2000:cts:pv=8000:t1=0.6/0.8:mw=0.9/4:w=data/candidates/vnet_v14.json:h=data/candidates/human_policy_v14.json:ad:mem=FILE:pick=max:style=X:te=5:op:hb:tp`,
    models as in v1.4. The memory must be rebuilt with the current `opp_memory.js` (`op` and `hb` read what it adds).
    Preview takes 8 s instead of 2.4; every other decision 2 s as before. **The owner said yes (Dec 22), the 8 s preview
    included: it starts on the best six combos after v1.4's 1,600-game qualifier.** Code: 059d7bc3.
  - The memory rebuild, tried on all 7,502 ladder games: 2 min 18 s, 3.4 MB, 4,414 of the 4,459 recent games kept have
    their turn 1 and 2. It needs the ladder client's own files (opponent, side, result, log in one); the published
    `ladder/games/*.json` have no log in them and give "0 games".
- Dec 22, **the preview for v1.5 is settled: `pv=8000:t1=0.6/0.8:mw=0.9/4`.** A last run on 571 fresh previews, scored
  as before (what the opponent really brought, then played out):
  - 8 s with the turn-1 look and the weighted memory against v1.4's preview: +4.8 points [+1.5, +8.0]; with the 500
    previews of the run before, **+5.8 [+3.5, +8.2]**.
  - Weighted against flat memory, both with the look: -0.3 [-3.0, +2.4] here, +6.0 [+3.1, +9.0] before, +2.7
    [+0.7, +4.7] together. The first run overstated it; it stays in, as the likelier of the two.
  - Most of these opponents are regulars (463 of 571 previews had their six met 10 times or more). Of the 62 with a six
    met twice or less the gain can't be told: -0.8 [-11, +9].
- Dec 22, **a closed team's sets guessed from whole real teams** (`tp`, `harness/team_prior.js`, `data/teams_md.json`;
  off by default). The App project's finding: a set depends on its teammates, so a team counts e^2.5 times as much for
  each Pokémon more it shares with the one we face (their 10,671 Reg M-D teams, the newest of Dec 20). `infer.js` starts
  its beliefs from them (90%, usage stats the rest) and keeps what goes together: the nature with the item, whole move
  sets, and a revealed move now makes the items and Megas of the sets that have it likelier.
  - On our ladder games of Dec 21-22, each opposing six once (418), what they went on to show was given these chances
    at turn 1: item 0.60 before, 0.70 now (log loss 0.959 to 0.685); moves 0.75 to 0.81 (0.480 to 0.406). Sixes in the
    file (30% of them) gain most (item 0.61 to 0.78), new ones less (0.59 to 0.66). At turns 3 and 5 the gain is as big.
  - Does it win more? v1.4 against itself with `tp`, 600 closed-sheet games with real ladder teams, 70% of them taken
    out of the file, 1 s a move: **317-283, 52.8% [48.8, 56.8]**. Not proof by itself, but it fits the App's own 53.1%
    of 414 [49.3, 57.2], and the rule set beforehand was to keep it if it won or did no harm. It goes into v1.5.
- Dec 22, **a move sealed by Imprison is asked of the engine again** (`hiddenRejection`, `harness/lib/choices.js`). On our
  right-hand Pokémon Showdown only shows the seal by rejecting the choice, as with a hidden trap; the player took that
  for a fault and let the fallback choose. It also made the harness's fault test fail about once in 50 runs. It never
  came up in 6,746 ladder games (four hidden traps did), so no result is affected. In v1.5.
- Dec 22, **the turn-1 memory stays out of the preview (`op`, not `op=2`).** Over all 2,968 first turns, does preview's
  turn-1 look at the leads really played know what they were worth against the real replies (judged by playouts)?
  Correlation without the openings 0.523, with them 0.513 (difference -0.010 [-0.022, +0.003]); against a six met five
  times or more 0.505 and 0.492 (-0.014 [-0.031, +0.003]), one to four times 0.508 and 0.518. The openings do set the
  *level* right (against regulars the look says 0.442 without them, 0.546 with, and it was worth 0.540), but they lift
  every pairing about alike, and preview needs to tell pairings apart.
- Dec 22, **other people's openings with the same leads: nothing to add.** Pooling what everyone else did on turn 1 with the
  same Pokémon (alone, with its lead partner, or against our leads), under the opponent's own games, on 6,796 choices:
  log loss 1.354 without the pool, 1.345 with the best of eleven poolings (against our leads, weight 10), and for a six
  not met before 1.700 to 1.681-1.698 with no more choices named right. The human model already knows what people in
  general do; only a player's own games add to it.
- Dec 22, **published tournament lists as set priors: not adopted.** The App agent's file of 1,322 Reg M-D tournament
  teams guesses our opponents' sets better than Reg M-C stats, which the App used before. The engine's priors
  (`data/usage.json`) already blend in 9,452 real Reg M-D teams, so they gain almost nothing. Log-probability of what
  opponents revealed in 4,737 of our ladder games (each species' moves scaled to four, items to one, Megas counted
  with their base):

  | Priors | Moves, all games | Moves, a six not met before | Items, all | Items, not met before |
  |---|---|---|---|---|
  | `data/usage.json` (live) | -0.322 | -0.509 | **-0.660** | -0.857 |
  | tournament lists alone | -0.379 | -0.693 | -0.801 | -1.137 |
  | live with up to 30% lists | -0.312 | -0.501 | -0.661 | **-0.855** |
  | live with up to 60% lists | **-0.307** | **-0.500** | -0.669 | -0.862 |
  | `usage_md.json` (no Reg M-C where there is Reg M-D) | -0.324 | -0.516 | -0.696 | -0.881 |

  The best blend gains 0.015 on moves and loses 0.008 on items, and most of the move gain is against sixes met before,
  whose sets the opponent memory often knows anyway. Keeping part of Reg M-C in the priors is right: without it
  (`usage_md.json`) both get worse.
- Dec 22, **regulars open the same way** (`op`, `human::Openings`, `opp_memory.js`'s `openings`; off by default). 74% of
  v1.3's games were against a name and six met ten times or more, and the engine predicted their moves as a stranger's.
  Now the memory keeps what each of their leads did on turn 1, with both lead pairs, for the last 60 games; on turn 1 the
  human model's probabilities move toward that, first by the games with these leads of theirs (the model weighs 8
  games), then by those with these leads of ours too (1.5). On 3,883 ladder games, each from the games before it, by the
  six alone (the logs hold no names):

  | | model alone | with the openings |
  |---|---|---|
  | each Pokémon's choice right | 37.6% | **52.8%** |
  | its log loss | 1.721 | **1.368** |
  | the whole first turn right | 13.1% | **34.2%** |

  - It chooses better too. Our turn 1 against their real one (`offeval`, `op=1`, 300 ms, judged by playing on with the
    quick player), 2,968 positions): **+2.5 points of win chance [+1.9,
    +3.2]**, by quarters of the games +2.5, +2.0, +2.7 and +3.1, each beyond its error, with fewer attacks into Protects
    (17.7% against 21.5%). That is one turn's gain, once a game. The refit human model, the last thing to predict moves
    better, gained nothing in the same test over all turns.
  - With the openings in, how far turn 1 trusts the prediction hardly matters: human weight 0.72 (where `ad` starts it)
    against 0.9 +0.0 points [-0.6, +0.6], 0.97 +0.1 [-0.3, +0.6]. The weight stays as it is.
  - Remembering both Pokémon's acts as a pair adds nothing over each one's (joint log loss 2.66 against 2.68).
  - **Turn 2** repeats less, and later turns hardly (`hb`, `human::Habits`, `opp_memory.js`'s `habits`; off by default). The memory keeps what
    each Pokémon chose from turn 2 on, and turn 2's acts with the leads. A move's probability is multiplied by how much
    more often than its usual rate this opponent chose it (4 expected choices of doubt, at most 4 times either way; not
    Fake Out or First Impression, whose chances the count can't know), then turn 2 moves toward what they did on it with
    these leads (40 games of doubt, 12 with ours too). On the same games turn 2 goes from 42.2% to 46.1% right (log loss
    1.599 to 1.503) and later turns from 42.6% to 43.2% (1.489 to 1.468). Our choices follow
    (`offeval`, as for turn 1): on turn 2 **+0.6 points [+0.2, +1.1]** over 2,936 positions, with fewer attacks into
    Protects (14.8% against 15.5%); from turn 3 on +0.1 [-0.4, +0.6] over 2,275, nothing we can see. So `hb` now means
    turn 2 only; `hb=all` keeps every later turn, for tests.
  - `op=2` also gives preview's turn-1 look those openings: against leads seen n times, their usual turn 1 with weight
    0.9 n / (n + 1) and best play otherwise. Being checked: whether the look then knows better what leads are worth.
  - An older memory file works but holds no openings: `node harness/opp_memory.js build` makes them from the game files.
- Dec 22, **the next turn's game with only the pairs it needs** (`nash::solve_lazy`, double oracle: solve among a few
  choices, add each side's best reply to the other's mix, stop when neither gains more than 0.005). Both the turn-1
  look and the search's two-turn lookahead solve a one-sample matrix of ~28 by 28 reduced choices, and nearly all their
  time is its simulations. At turn 1 (120 pairings) it simulates 222 of 782 pairs and gives the whole matrix's value to
  0.0004 on average, 0.0037 at worst; a look costs 12.5 ms against about 31. On 60 logged positions the lookahead's
  game costs 7.1 ms against 16.8 (2.4 times faster; mean value 0.5522 against 0.5531), measured beside a running test.
  The turn-1 look uses it; the search only with `$VGC_LAZY=1` (player spec `lz=1`), off: 1,000 games
  against the full matrix at 300 ms a move came out 493-507 (49.3% [46.2, 52.4]), so the time it saves buys no
  strength there. It stays on for the turn-1 look, where it is what makes the look affordable. The harness takes the
  look as `t1=W[/SHARE]` with a longer `pv=`.
- Dec 22, **both models were reading the position wrong** (`search/matchup.rs`, `vnet::Enc::V2`, `human::Dmg::V2`; the
  v1.5 models keep the old reading and evaluate exactly as before). Found by following the engine's blind spots
  (Indeedee-F, rain) into what the networks are told:
  - **The value network's Speed and damage inputs left out items, abilities, weather, terrain and screens.** 83% of
    v1.4's 1,401 ladder games had a Pokémon whose Speed it could get wrong: Unburden in 67%, Choice Scarf in 35%,
    Sand Rush in 11%. `matchup::estimate` now has all of these, moves of varying power, several hits, and a Mega
    Evolution still to come (it happens before anyone moves). Against the simulator's own calculation over 16,495
    attacks (`tests/matchup.rs`), the mean error falls from 6.3 points of the target's HP to 1.1, attacks off by more
    than 15 points from 15% to 1%, and Speed is right every time. An encoding costs 8.7 us against 5.4.
  - **The human model** missed the same kind of thing (Pixilate and kin, Weather Ball, several hits, absorbing
    abilities) and, worse, was told almost nothing of the position: not who moves first, who is about to faint, the
    field, or who it aims at. It now has 28 more inputs and embeddings of the target, ally, foes and own item.

  Log loss of the human model on choices from games it wasn't fitted on (lower is better), and how often its first guess
  is right:

  | | v1.4 / v1.5 | new |
  |---|---|---|
  | ladder opponents, 804 games to v1.3 (8,503 choices) | 1.554, 41.2% | **1.342, 49.8%** |
  | v1.4's ladder opponents, 294 games (3,183) | 1.567, 41.0% | **1.376, 48.5%** |
  | other people's Reg M-D games (8,104) | 1.635, 38.2% | **1.442, 45.9%** |
  | the same, both Pokémon's choices right | 19.1% | **25.5%** |

  Step by step on the first row: right damage 1.534, the threat to a Pokémon switching in 1.531, v1.4's games as
  data 1.523, the position's inputs 1.418, a network of 128 for 64 1.404, embeddings 1.361, a network of 256 1.342.
  - **Self-play as people play.** `vgen` with the new human model on both sides (`human human`) makes 200 games a second
    against 15 for `quick`. A network trained on 40,000 such games, and on no human result at all, predicts who wins
    human games as well as v1.4's (log loss 0.447 against 0.447 on 2,564 held-out positions, 0.458 against 0.454 on
    v1.4's ladder games). With the human records beside them: **0.432 and 0.448**.
  - Embeddings of species, items, abilities and moves in the value network (`train_vnet.py --ids 1`) did worse on
    human records alone: too few results to learn from. The data files carry the IDs (`XROW`) for a larger try.

  - **Move choices judged against real replies: no clear difference.** 2,400 turns of 1,098 held-out ladder games, 300 ms
    a move, scored by quick play to the end (`offeval`, which keeps the old models as its judge). Against today's
    models: the new human model +0.0002 a turn [-0.0056, +0.0060], the new value net -0.0039 [-0.0100, +0.0022], both
    +0.0021 [-0.0046, +0.0088]. An interval that wide is about ±5 points over a nine-turn game, so this test can't
    settle a gain of the size we expect; matches of whole games can, for the same time. Both models read Protect a
    little better (attacks into one: 21.1% to 19.0% with the new human model).
  - **How far the value net's data goes** (log loss on 2,564 held-out positions of others' games / 10,122 of v1.4's
    ladder games; v1.4's net 0.447 / 0.454). Two seeds of one recipe differ by up to 0.006, so one run proves little:

    | trained on | log loss |
    |---|---|
    | 40,000 self-play games and the human records | 0.432 / 0.448 |
    | 100,000 and the human records, three seeds | 0.434 / 0.442, 0.432 / 0.443, 0.438 / 0.448 |
    | 220,000 and the human records | 0.444 / 0.448 |
    | the same, twice the network (64 and 128) | 0.443 / 0.453 |
    | the same, with ID embeddings | 0.435 / 0.451 |
    | 220,000 self-play games alone | 0.450 / 0.457 |
    | that one, then two epochs on the human records | **0.434 / 0.443** |

    More games or a bigger network don't help past this. Mixed in, self-play drowns the human records once there is much
    more of it; learned first, with the human records after, it doesn't. The last row is the candidate.
- Dec 22, **how v1.6 will be judged.** The Teams agent found that a team's win rate in games between two engines says
  nearly nothing about its ladder rating (r = -0.09 over 14 teams; single matchups carry some signal, 0.43 ± 0.13).
  So the tests that count are the ones with people's play in them: real replies, real previews (`previeweval`), and
  matches against the human model's player (`human`); an engine-against-engine match only shows nothing got worse.
  The integrator also asked for proof that v1.5's models play the same on the new code: whole games with a fixed
  number of simulated turns (no clock), every winner, length and final HP compared. **Done: 156 of 156 games the same.**
- Dec 23, **which simulations predict real wins** (the most useful measuring tool so far). Each of 1,889 finished
  v1.4 and v1.5 ladder games was simulated from the fours both players really brought, by several kinds of player,
  and the simulated win rate held against who really won. "Pick" compares our four with our average four in the same
  matchup, so it says what a better preview by that judge's measure is worth. Noise in the simulations is corrected
  for (two independent halves, each the other's instrument); intervals are 95%.

  | who plays the simulated games | one point of a better pick is worth, in real points |
  |---|---|
  | people against people (the human model on both sides), to the end or 6 turns and the evaluation | **0.76 [0.56, 0.98]** |
  | the engine (`quick`) against people | 0.72 [0.42, 1.10] |
  | most damage now, both sides (`greedy`), 3 turns | 0.08 [-0.01, 0.19] |

  `preview_search`'s matrix, the part v1.5's turn-1 look corrects, is made of the last kind.
  - **Moves.** The same for 7,355 of our turns (their real reply, then human-like play to the end, `offeval real any
    --judge play:human`): a point of a better move is worth **0.88 [0.79, 0.99]** real points, a point of the position
    0.98 [0.95, 1.01]. So `--judge play:human` is the judge to use, with a human model the settings don't use
    themselves: a setting judged by its own model is flattered (the race's gain read +4.9 by its own, +3.5 to +4.5 by
    others).
  - **The race** (`rc=6:ms=8000`) against v1.5's preview, 172 ladder previews, five judges: +4.5 ±1.4 (v1.3's human
    model, used by neither), +3.8 ±1.5, +3.5 ±1.7, and with the engine against people +2.7 ±2.4 and +3.6 ±3.2.
    Shared between two human models (`rh=`): +1.7 to +4.5. With 2 s instead of 8: about a point less.
  - The fours really played scored 2 to 3 points below the same version's preview run on the opponent's true sets: what
    closed sheets cost at preview. The race can now play over 16 guesses at their sets (`previeweval cl=16`).
- Dec 23, **v1.5 against v1.4**: the Versus project's 2,250 games, 1,184-1,066 (52.6% ± 1.9), about +18 Elo. On the
  ladder, adjusted for opponents' ratings and sixes, they are level so far (0 [-40, +41] after 705 games). A rating gap
  between opponents is worth about a third of what Elo assumes on our games, so performance ratings of versions that met
  different opponents don't compare. The next version should alternate with v1.5 game by game.
- Dec 23, **the new networks on unseen turns.** 2,066 of our turns from ladder games neither network was trained on, the
  opponent's real reply, `--judge play:human` with v1.3's human model, 0.6 s a move, against v1.5's networks: the new
  human model +0.6 ±0.4 points a move, with the new value network too **+1.0 ±0.5**. (On games they may have been trained
  on they look better, so only unseen ones count.)
- Dec 23, **the move race** (`mr=TURNS[/SHARE[/WEIGHT[/KEEP]]]`, off by default): the last share of a move's time replays
  the search's best six against the same replies and dice, a few turns played like people and then the evaluation. On top
  of the new networks +0.1 to +0.3 ±0.55 at 0.6 s: not shown yet; being tested at 2 s. Its say grows with its games
  (`RACE_DOUBT`): with closed sheets the search's first pass (every pair twice, about 27,000 turns) can leave it few.
- Dec 23, **our ladder field is bots.** The integrator's count: of our last 1,300 games, 1,245 (96%) were against 24 accounts
  with Showdown's bot rank and 55 against 19 ordinary ones (62% and 67% won), as Showdown pairs a registered bot with
  other bots and players who opted in. (The logs in the repo hide names, so this session couldn't check it.) So a ladder
  result, a judge calibrated on it and a "human" model trained on it speak about that field. From here on every change
  is measured twice: on our unseen ladder turns, and on people's games (`rev_pos.jsonl`: 370 held-out Reg M-D Bo3
  replays, both players' turns, the other player's real reply). The goal, Champion rank, is against people.
  - The integrator then labelled every account (anonymous) and whether it has the bot rank: bots are 80% of v1.3's games,
    90% of v1.4's, 96% of v1.5's, and **five bots make up 71% of v1.5's games against bots**. With the opponent itself
    accounted for (`tools/ladder_diff.py`), the versions order as before; the tool prints the current numbers, and
    `bots` or `others` as its last argument splits them.
- Dec 23, **the parts of v1.6 on games between people**: 3,734 turns of 369 held-out Reg M-D Bo3 games (`rev_pos.jsonl`,
  both players, the other's real reply), 1 s a move, `te=5`, `play:human` with v1.3's human model as judge. Points of
  win chance a move over v1.5's networks and search:

  | | gain |
  |---|---|
  | new human model (`human_policy_v16.json`) | +0.85 ±0.32 |
  | and new value network (`vnet_v16.json`) | +0.79 ±0.36 |
  | and the move race (`mr=4/0.5/1`) | **+1.39 ±0.37** |

  The race adds +0.59 ±0.28. The value network adds nothing against people here (-0.06 ±0.27); on our ladder turns it
  added +0.40 ±0.44 on top of the human model.
- Dec 23, **closed sheets**, the same test on our unseen ladder turns with only what the engine knew then (2 s a move, 846
  turns so far): new networks +0.7 ±0.7, with the race +1.2 ±0.7, over v1.5. Seeing the real sets would be worth another
  +0.9 ±0.7. Eight guesses at their sets instead of four +0.2 ±0.5, two -0.2 ±0.6, the back two from their leads (`bk`)
  -0.2 ±0.4: nothing shown.
- Dec 23, **how good the guesses at hidden sets are**, counting only items and moves really shown later in the game
  (1,000 ladder games, the chance our turn-1 guesses gave them; the opponent's six met before 0 / 1-4 / 5-19 / 20+ times):
  items 0.76 / 0.90 / 0.98 / **0.99**, moves 0.87 / 0.93 / 0.97 / **0.99**. Against regulars there is nothing left to gain
  from sets; against someone new there is. (The records' unseen sets are filled in, and measured against those the
  guesses look worse than they are, as does the "cost of closed sheets" above, which searches and judges with them.)
- Dec 23, **learning from our own results** (`own`, v1.6; the integrator's finding). On the ladder the same few opponents
  come back again and again (60% of v1.5's games are the 11th or later with the same two teams), and until now nothing
  remembered how our own plans did against them. Over 6,576 games in 803 repeated pairings a lead pair's true chance differs
  from its pairing's by about 12 points (one standard deviation) and so does a four's, well beyond luck (+23 log units
  for the leads alone). `preview::OwnResults` is a regression over the last 60 results with the same two teams (standard
  deviations: pairing 0.115, leads 0.122, four 0.122, one game 0.458; a game's say about a plan fades by 0.97 a game), and
  each plan's part is added to its value while the preview still compares plans. A plan never tried gets a little extra
  (`hope`, 0.3 standard deviations of what is unknown): worth 1 to 2 points in a simulation. Walking forward through the ladder
  games, a point of forecast was worth 1.23±0.32 real ones (v1.5 alone 1.12±0.64); plans within a point of its favourite
  scored 5.7 points over the pairing's forecast (917 games), those 5 or more below 2.5 under (1,801). Its favourite was on
  average 5 points above the plan played, so **up to about +5 points of win rate against regulars**; less in play, as
  the evaluation has its say too. Results alone say more than results less the preview's value, so older memory files serve as
  they are. Next: plans carry over a little to opponents with similar teams (+4 log units), which would help against new ones.
- Dec 23, **are we too hopeful against Indeedee and Dondozo?** The integrator found our turn-1 value about 11 points too
  high in those games. Mostly it is who plays them: with the same opponents compared with and without it (v1.3 to v1.5),
  Indeedee's gap falls from -11 to -6.8±5.4 and Dondozo's from -7 to -2.9±3.9. Games played out from those positions by the
  human model run as high as the network does, so the network isn't the cause; v1.6's reads them 4 to 5 points lower.
  Nothing to fix in the simulator from this; `own` learns the rest opponent by opponent.
- Dec 23, **and on turn 1** (`own` too; `human::OwnOpenings`). Where both sides lead as they did in earlier games of the same
  pairing (35% of v1.5's games had that three times or more before), what we chose on turn 1 is worth more or less than
  the search thinks by about 17 points (one standard deviation, +14 to +16 log units over the leads alone). Walking forward
  through 2,283 games, a point of forecast was worth 2.2±0.8 real ones (v1.5 alone 1.9±1.1, though it already predicts
  their turn 1 from memory): choices within a point of the best one tried scored 2.8 points over forecast, those 5 or more below
  3.0 under. The best tried was about 2 points above the one played, so about +2 to +4 points in those games. Each
  choice's part is added to its row of the matrix game and carried through the move race; a choice never tried gets nothing.
  The memory keeps what we chose, not only what the log shows: one knocked out before it moved never appears there,
  and those are the choices to learn from. Older memory files have no turn 1s of ours until rebuilt from the games
  (`node harness/opp_memory.js build`), which takes them from the logs.
- Dec 23, **v1.6's preview with closed sheets**: 200 ladder previews of games no candidate network was trained on, each version's
  preview choosing from what it knew then, five judges on the true sets. Over v1.5's preview: the race (`rc=6`, new
  networks) +2.7±1.5 points on one guess at their sets, +2.5±1.5 on 16, **+2.8±1.5 on 16 with every other game played by
  v1.4's human model (`rh=`)**, +3.7±1.5 if it knew their sets. All five judges put each of them ahead. v1.6 takes `rc=6` with `rh=`:
  the differences among them are noise, and two models can't be fooled by the same mistake.
- Dec 23, **the same on games between people**: 300 previews (open sheets) from held-out Reg M-D games. Over v1.5's preview: the race
  +1.2±1.1 points, with `rh=` **+1.5±1.1**. The judges don't agree as they did on ladder previews: the three that play games out give
  the `rh=` version +2.4 to +3.4, the two that solve turn 1 and play three turns on give it -0.3 to -0.5 (±1.7). Kept: better on the
  ladder's previews by all five, and at worst even here.
- Dec 23, **v1.6 against v1.5, the final match**: 600 games between the two at full ladder settings through the harness (closed
  sheets, 2 s a move, 8 s at preview, both with their memory), ten pairings of teams, sides and teams swapped: **342-258, 57.0%
  [53.0, 61.0], +49 Elo [+21, +78]**. No errors and no fallbacks. By meeting of the same pairing: 1-20 56%, 21-40 63.5%, 41-60 51.5%, so
  this doesn't show `own` growing with time (both sides learn here, and these are two engines that change what they do; on the
  ladder regulars repeat themselves). The match was planned at 400 games and set to 600 after its first four, before any other
  look at the score. It was played before the Aurora Veil fix below.
- Dec 23, **what Tyranitar shows us**. Versus: Dragonite v1.5 904-1,346 Tyranitar v1.1 with open sheets, 40.2% ± 2.2. v1.5's turn-1
  value averaged 0.60 in games it won 40% of: against a player that predicts it, our reply model is wrong and our value hopeful.
  Tyranitar's predictions read how well each reply does in its own search, not only what kind of action it is, and are
  much sharper on our ladder's replies than v1.4's human model by its session's measure (2.13 against 2.55). That is the first
  thing to try for v1.7 (`search::reply`, a network over the human model's chances and the search's first pass).
- Dec 23, **a blind spot: Aurora Veil as Froslass Mega Evolves** (fixed in v1.6). `slot_useless` threw out Aurora Veil whenever it
  wasn't snowing at the start of the turn, for us and for them. Mega Froslass brings the snow itself, so its teams' usual
  turn 1 was neither played by us nor expected of others; it faced us on turn 1 in about 9% of ladder games. The same
  filter dropped a Mega's attacks into a Ghost on the turn it evolves (Mega Salamence's Double-Edge, Aerilate) and Weather
  Ball into a Ghost in any weather. Found by asking which real replies the search never considers (605 of 10,686; 395
  are a second Protect in a row, still left out). On real ladder turns with an unevolved Froslass on the field, the new
  filter against the old one, v1.6's settings, 1 s, `play:human`: **with our own Froslass +3.4 ±2.5 points (132 turns; turn 1
  +4.3 ±2.9), against theirs +1.3 ±1.4 (320; turn 1 +1.8 ±1.5)**. Every version up to v1.5 has the blind spot. Test:
  `moves_that_the_turn_makes_work`.
- Dec 23, **v1.6 as proposed**: `eng:2000:cts:pv=8000:rc=6:rh=…/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=…/vnet_v16.json:h=…/human_policy_v16.json:ad:mem=FILE:pick=max:style=greedy:te=5:op:hb:tp:own`
  (paths absolute, in `data/candidates/`). The final build played 16 more games in Showdown without an error or a fallback.

- Dec 23, **the second look** (`rp=FILE`, `$VGC_REPLY`, `src/search/reply.rs`; for v1.7, off without a file). The human model
  reads what kind of action each of their options is, not what it does this turn. Once the search has run through every pair, a
  small network (26 numbers for each of their joint actions: how it fares against our balanced play, against anything, against
  human play, at its worst, its share of the equilibrium, its ranks, what kind of action it is, and the human model's chance)
  gives each option's chance again, and the search goes on with those. The idea is from Tyranitar's `foresee`. Training:
  `offeval --replies 1 --save FILE` writes the search's first pass with the real reply marked, `tools/train/fit_reply.py`
  fits it (two hidden layers of 48; 96 was no better; it overfits after about three passes over the data).
  - *Prediction*, surprise per decision on games no part was trained on: our ladder 2.434 (v1.6's model alone) to 2.228,
    people's games 2.571 to 2.440 (±0.02).
  - *Moves*, v1.6's settings with and without, 1 s, `--judge play:human` with a human model neither uses (v13f), games not trained on:
    **ladder +0.87 ±0.41 points a move (3,064 turns), people +0.39 ±0.35 (3,731 turns)**. It changes the move on about 32% of turns.
  - Next: three times the people's games to train on, more trust in the reply model once it is sharper, a match against v1.6.
- Dec 23, **the second look, refined** (v1.7's candidate). It now also reads 42 of the human model's own numbers on each joint
  action (both Pokémon's added up, and the pair's): knockouts, damage, danger, who is faster, repeats. 33,858 more decisions
  of people's games to train on, and 5,591 from the 1,190 ladder games since the last fetch. The trainer keeps a running average of the
  weights, which ended the overfitting. One network for our ladder and for people is as good on each as one of its own.
  - *Second Protects in a row* (`ag=1`) are among their options now: they were left out as nearly useless, but the
    ladder's players choose one on 22% of the turns they could. (`ag=2` considers ours too, untested.)
  - *Prediction*, surprise per decision, unseen games: newest ladder games 2.473 to 2.213, people's games 2.589 to 2.416 (±0.025). Not
    comparable with the figures above: second Protects count here, and the ladder games are newer.
  - *Moves*, against v1.6's settings, 1 s, `play:human` with v13f as the human model, all on games not trained on:

    | | ladder (2,819 turns) | people (3,731 turns) |
    |---|---|---|
    | second look | +0.61 ±0.38 | +0.41 ±0.35 |
    | and second Protects (`ag=1`) | +0.68 ±0.40 | +0.47 ±0.34 |
    | and full trust in the prediction (`hp=1`) | +0.80 ±0.39 | +0.54 ±0.34 |

    Points of win chance a move. Trust stays at 0.9: the extra isn't clear, and a player who is always predicted can
    be led.
  - `data/candidates/reply_v17.json` is the same network fitted on the ladder's test half too (people's test games still
    kept out: 2.422).
- Dec 23, **a guess the dex doesn't know** (fixed in v1.7; found by Tyranitar's session, once in 2,445 decisions against people's
  teams). `data/teams_md.json` lists two Berries and an ability the regulation doesn't have; a guess at a hidden set that drew one
  made the engine refuse the position ("unknown item"), and the harness's fallback player moved. An unknown item or ability of
  theirs now counts as not known; in our own sets it is still an error. Test: `unknown_guesses_are_not_known`.
- Dec 23, **v1.7 against v1.6: 348-252 (58.0% [54.0, 62.0], about +56 Elo)**. 600 games in Showdown's simulator, both at full
  ladder settings (2 s, 8 s previews, closed sheets, memory), ten pairings of our teams, each side playing each team in turn. v1.7
  was ahead in nine of the ten pairings, and by the same margin early and late in the match (57%, 59%, 58% by thirds). No errors, no fallbacks.
  Played before the unknown-guess fix above, which matters about once in 2,400 decisions. The final build, with that fix, passed all tests and
  played 40 more games (23 won) without an error or a fallback. This is against one opponent that plays our own way: v1.7 is not yet
  measured against Tyranitar or on the ladder.
- Dec 23, **v1.7 as proposed**: v1.6's spec with `:rp=…/data/candidates/reply_v17.json:ag=1` added:
  `eng:2000:cts:pv=8000:rc=6:rh=…/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=…/vnet_v16.json:h=…/human_policy_v16.json:ad:mem=FILE:pick=max:style=greedy:te=5:op:hb:tp:own:rp=…/reply_v17.json:ag=1`.
- Dec 23, **the human model 2.4 times faster** (the v1.8 candidate; the engine calls itself `1.8-candidate` from here). Nine tenths of a played-on game was
  the model choosing the players' moves. It now works its embeddings and standardization out once as it loads, skips features that are 0,
  uses eight-wide instructions where the processor has them (x86-64 with AVX2, tested for at run time; elsewhere as before), finds
  features by number instead of by name, makes one damage estimate for both Pokémon, and has no hash maps. `bench_search`: `joint_probs`
  79 to 33 us a side; four turns as people play them and the evaluation 500 to 240 us, so the move race and the preview race get
  twice the games in the same time. The probabilities agree to about seven digits (rounding).
- Dec 23, **tried for v1.8 and not taken**:
  - *Full trust in the second look* (`hp=1` over 0.9): +0.09 ±0.21 points a move over 6,550 unseen turns.
  - *Second Protects in a row among our own options* (`ag=2`): -0.06 ±0.36 on the first 858 turns, changing 10% of moves; stopped there.
  - *A model of our own play for the games played on.* The human model fitted on 72,000 decisions of our own versions
    predicts our next version's choices hardly better than the model of people does (1.422 against 1.440 a choice, 6,504 unseen
    choices): what sets the engine's play apart isn't in features this cheap, so our side goes on playing as people do.
  - *Sharing the first pass between the guesses* (`fp=1`, `$VGC_FIRST_PASS`). With hidden sheets the first pass plays every pair of
    choices twice in each of the four guesses at their sets: on 27 real turns 605 ms of the 2 s on average and up to 2.2 s, so 8 of them
    got no lookahead at all. Shared, it takes 87 ms and every turn gets one. Yet the moves are no better: -0.16 ±0.41 points a move over
    1,352 hidden-sheet turns, and no better on turn 1 either (-0.19 ±1.28). The setting stays in the code, off.
  - *More time to search.* 6 s a move against 2 s (about what three cores would give): -0.51 ±0.82 points a move on 266 hidden-sheet turns.
    A small sample, but no sign that search time is what limits the engine, so v1.8 doesn't ask for a second thread.
- Dec 23, **playing on beats the evaluation at naming the winner** (`src/bin/posval.rs`). A position's value taken as the mean of the value
  network's after a few turns of the human model on both sides, scored against who really won, on 2,742 ladder positions no network was
  trained on (1,184 games, log loss, each recalibrated the same way): the network alone 0.434; one turn on 0.420, two 0.418, four 0.422, eight 0.427,
  to the end 0.428. Two turns are 0.016 ±0.010 better than the network. No refit of the network ever gained as much, so v1.8's first
  aim was to teach the network those two-turn values (many positions, little noise), instead of single results.
  - **Teaching it to the network doesn't work.** 636,000 positions from people's games, each labelled with the mean of 12 two-turn games. Trained
    on the labels, networks do come closer to them (squared distance 0.0120 for v1.6's network, 0.0097 refitted, 0.0086 for one that also
    sees every pair of foes: who hits whom how hard, who is faster), but name the winner no better: on 8,226 unseen ladder positions +0.0016 ±0.0040,
    +0.0059 ±0.0057 (higher is worse); on people's 2,564, +0.0060 ±0.0092 and -0.0018 ±0.0100. Half labels and half results: -0.0020 ±0.0032 and
    +0.0004 ±0.0074. What the two turns add is what a glance can't hold, so it has to be played: the lever is how the search spends its time on
    played-on games (`mr`), which now cost half as much.
- Dec 23, **v1.7 went 4-11 against one ladder regular** (34-13 against the rest; v1.6 was 30-12 against it with the same team and style). Asked by
  the integrator whether the second look or `ag=1` misreads that bot. On 13 of those games: the second look predicts its replies better
  than the human model alone (by 0.28 ±0.19 a decision; 0.32 ±0.09 against everyone else); replayed against its real replies, v1.6's
  settings, each new part alone and both are worth the same (53.1% to 53.6%, ±3, 53 turns); the moves really played gained as much over
  random ones as v1.6's did (14.9 and 14.1 points a turn); the rolls cost 7.5 points a game (3.6 for v1.6). At a true rate of 60% a 4-11
  comes up about 1% of the time for one named opponent, more for the worst of several. So: probably luck, a small real drop not excluded,
  preview not examined. Nothing changed. To be counted again with more games.
- Dec 23, **Dragonite v1.6 beat Tyranitar v1.3 1,241-1,009 (55.2% ±2.4)**. Played by the Versus session: 2,250 games, 15 teams each way, hidden
  sheets, no fallback in 22,519 decisions (`versus/results/tyranitar3/`). Rounds 1-5 53.0%, 6-10 57.3% (+4.4 ±3.9), so the memory of
  earlier games probably helps. Won out of 150 with each team in Dragonite's hands: Gardevoir Trick Room 110, Floette + Garchomp-Z 105, Team A 102,
  Floette Goodstuff 98, Raichu + Staraptor 95, Floette + Kingambit 88, A-Volcarona 83, Team S 79, Tyranitar Sand 79, Salamence + Kingambit 75, Team B 70,
  Raichu + Salamence 67, The Martyrs 66, Froslass Veil 63, Perish Gengar 61. Perish Gengar is the only team Dragonite plays clearly worse than Tyranitar
  does (-10 points); untested guess: Perish Song pays three turns later, past the main search's two. v1.6 and v1.7 now each play the same games against Tyranitar v1.4.
- Dec 23, **how the search splits its 2 seconds makes no difference** (v1.8 candidate, 1,120 hidden-sheet ladder turns, points of win chance a move
  over v1.7's `mr=4/0.5/1`): played on for two turns instead of four +0.06 ±0.40; two turns with 80% of the time (and `fp=1`) -0.02 ±0.55; four turns
  with 80% +0.08 ±0.42. With the results above (more time, a shared first pass, a retaught network), the search is on a plateau: what it doesn't
  know is what they will do and what they hold.
- Dec 23, **the second look refitted, and told who the opponent is** (`fopp.py`, not in the repo yet; 1,494 decisions of v1.6's and v1.7's ladder games, all
  later than its training games; surprise per decision, lower is better): the human model alone 2.33, v1.7's network 2.06, refitted on newer
  ladder games counted three times 2.05, with a learned vector per regular (those with 80 decisions or more) 2.015. A bigger network or other ways of
  comparing the actions do no better. A small, real gain; next: 5,000 newer open-sheet replays for the human model under it.
- Dec 23, **the opponent model for v1.8** (`human_policy`; not adopted yet, the play test comes next). Four changes, each scored on games no model saw: the ladder
  games of Dec 23 (306 games, 3,195 choices of the opponents'), people's replays of Dec 20-23 (711 games, 15,876 choices) and the older
  held-out replays (370 games, 8,104). Surprise a choice, lower is better:

  | model | ladder | newest replays | older replays |
  |---|---|---|---|
  | v1.7's (`human_policy_v16.json`) | 1.383 | 1.441 | 1.442 |
  | the same network on newer replays and ladder games | 1.363 | 1.414 | 1.422 |
  | and told who the opponent is | 1.336 | 1.412 | 1.421 |
  | and a layer that compares the slot's options, smaller training steps | 1.307 | 1.384 | 1.402 |
  | and 1.5 million choices of Reg M-A and M-B players, then a last round on M-D and the ladder | **1.302** | **1.351** | **1.370** |

  - *Who the opponent is.* A learned vector for each of the 22 regulars with 60 games or more, one for the ladder's others, one for replays and one
    for each older regulation. It moves the hidden layer and the linear part, so it costs nothing a move. Names in the model are the codes of
    `games.json`; live, `who=FILE` turns a name into its code from a file that stays on the ladder machine (`oppWho` in the state). With
    everyone taken for "ladder" an earlier version had 1.348 on regulars (1.326 knowing them, v1.7's 1.399) and 1.189 on the others (v1.7's
    1.285, only 435 choices): most of the gain needs no name.
  - *Comparing options* (`human::Pool`): each option's score sees the maximum and mean of all of the slot's options through a second layer. It costs
    about half as much again as the scoring before, after the sums were kept in registers.
  - **It doesn't play better** (Dec 24). The model with its refitted second look (surprise a decision of the reply network: ladder 2.25 to 2.02, people
    2.45 to 2.31) against v1.7's settings, each choosing at 2 s, the choices judged by 512 played-out games each against what the other side really did
    (`offeval --judge none --save`, then `--choices`), points of win chance a move:

    | | 1,511 ladder turns, hidden sheets | 3,060 turns of people's games |
    |---|---|---|
    | the new opponent model | +0.06 ±0.44 | -0.13 ±0.31 |
    | and 8 guesses at hidden sets, first pass shared (`nd=8:fp=1`) | +0.17 ±0.47 | |

    The two choose the same move in half the turns, and where they differ it's by moves worth about the same. So a clearly better
    prediction of people is worth no more than half a point a move. An early lean against it on people's games (-0.6 ±0.6 after 892 turns) was noise. The
    judge plays on like v1.7's model, which may favour v1.7; two other judges are still to be asked. No v1.8 from this alone.
- Dec 24, **Dragonite tunes its own spreads** (`src/bin/spreadtune.rs`, asked for by the owner). `spreadopt`'s 1v1 races proposed bulk that lost games, so
  now games decide everything. Every game deals each of our six a candidate spread; blocks of eight games share opponent, previews and dice, and are
  compared within the block; one Bayesian regression reads all six at once: what moving first, hitting hard and lasting are worth to *this* Pokémon on *this*
  team, plus a remainder for each spread. Thompson sampling deals the next games and picks new candidates from the whole grid (any nature, any split).
  First 400,000 games by the model of people's play at 3,400 a second, which count a tenth, then 60,000 in Dragonite's own style, one turn deep (`lite` in
  `player.rs`, 140-270 a second), against people's play and against itself. Opponents (`tools/logs/tune_field.py`): 350 people's teams from the public replays and
  the 50 sixes our bots meet most (`teambuilder/meta/ladder-field` on main), half of the games each, the latter previewing as they really do. The whole new team then meets the
  old one in new games against 350 other people's teams, the regulars with spreads drawn anew. About 11 minutes a team.
- Dec 24, **open sheets and best-of-threes** (the owner wants the bots on the Reg M-D Bo3 ladder). Up to v1.7 two things were lost with open sheets,
  without an error; both are fixed in the harness and `src/position.rs`, after v1.7 was frozen, and closed-sheet play is unchanged:
  - *The memory wasn't read* (`mem=`, `mw=`, `op`, `hb`, `own`, the belief `ad` carries over): the lookup sat in the closed-sheet branch.
  - *The sheet's natures were dropped* (found by Tyranitar's session). Champions' sheets show them; ours were guessed. The client now passes them on, and
    the engine draws stat points among spreads people use with that nature. By a simulation on the usage lists, how far a guess is from the truth on
    average: main attacking stat 6.4% before, 3.8% with the nature and any points, 1.9% with that nature's points; speed 6.7%, 3.6%, 1.6%.
  - *What players change in a set.* 9,164 public sets with games 1 and 2: whoever won game 1 leads the same pair again 49% of the time and brings the
    same four 60%; whoever lost 24% and 30%. A game they lost should count less when the memory guesses the next one: log loss of the next lead pair over
    25,374 previews 2.685 with no memory, 2.329 with `mw=0.9/4`, 2.256 with lost games at 0.375 (2.262 at 0.25, 2.262 at 0.5). `mw=D/S/L` does it; use
    `mw=0.9/4/0.35` in best-of-threes. The bots of the closed ladder haven't been checked for this, so L stays 1 there.
  - Whether it wins games: see the v1.8 match below.
- Dec 24, **v1.7 beats Tyranitar v1.4** (Versus, 2,250 games, ladder conditions): 1,209-1,041, 53.7% ±2.0; v1.6 on the same pairings 1,050-1,200, 46.7% ±2.2. The
  gain of 7.1 ±2.8 points, about 49 Elo, agrees with v1.7's own match against v1.6 (+56 Elo). By team +0 to +13 points (each about ±11): largest for Froslass Veil,
  S, A, Raichu-Y Salamence, B and A-Volcarona; none for Raichu-Y Staraptor. Neither side gained from its memory over ten rounds (v1.7 54.2% in rounds 1-5, 53.2% in 6-10).
- Dec 24, **Dragonite v1.8 beats v1.7 in best-of-threes: 216 sets to 114 (65.5% [60.3, 70.6]); 59.5% [56.1, 62.9] of the 812 games**. Open sheets, 2 s a move and 8 s
  a preview, every ordered pair of the 11 ladder teams three times, both sides on greedy with the memory on and a new name each set, so all they knew came from the
  set itself. The rule, set before the match and applied once at its end: the whole 95% interval of the game score above 50%. No fallbacks, refused choices or
  errors. v1.8 is v1.7 plus the three open-sheet changes above and the faster human model; with closed sheets it is meant to play like v1.7 and wasn't tested against it.
  - Game 1, where there is nothing to remember yet: 55.8% [50.4, 61.1] (330 games). Game 2: 60.0% [54.7, 65.3]. Game 3: 66.4% [58.9, 74.0] (152).
  - **The gain from memory is flattered.** v1.7 led the same pair again after 69% of its losses and 73% of its wins; people do after 24% and 49%. It is much easier to
    remember than a person is. The game 1 figure doesn't have this problem; the memory's worth against people is being tested on previews of public sets.
  - v1.8 led the same pair again after 92% of its wins and 43% of its losses, so a person who expects a repeat can prepare for it. To be looked at.
- Dec 24, **is repeating the leads after a win a weakness against people? No sign of it** (9,017 public sets). Game 1's winner takes game 2 60.2% ±1.4 of the
  time when they lead the same pair again and 59.0% ±1.4 when they change; when they repeat and the loser changes, 59.4% ±1.6. Nor do people pick their next leads
  against what they faced (25,318 previews, held out): type matchups against the other side's last leads improve the guess by 0.0018 ±0.0014 after a loss, no more
  than matchups against their whole six do (0.0017 ±0.0012). So v1.8's 92% repeats after a win stay. A prepared opponent could still use them.
  - The memory's formula is about as good as one fitted freely to the same history: 2.256 with `mw=0.9/4/0.35` or so, 2.261 for a conditional logit with eight
    terms. The preview network under the same logit reaches 2.231, so what is left to gain is in the first guess, not in the memory.
- Dec 24, **what the memory is worth against people: about 1.7 points of win chance a preview in games 2 and 3** (`mw=0.9/4/0.35` +1.72 ±1.69, `mw=0.9/4` +1.54
  ±1.80, against no memory). 800 previews from games 2 and 3 of public open-sheet sets: the engine picks its four in the player's place, then the game is played on
  32 times against the four the opponent really brought (fast players for both). After a game the opponent won, +3.47 ±2.51; after one they lost, -0.17 ±2.21, as
  the numbers on repeated leads suggest. In v1.8's match against v1.7 games 2 and 3 looked much better than that because v1.7 repeats itself.
  - The same with the preview network (`VGC_PREVIEW_NET=1`) for the first guess: +0.46 ±1.57 with the set's memory, +0.71 ±1.62 without. It predicts people
    slightly better, but 800 previews can't show that it picks better, so it isn't adopted. With it the memory is worth +1.47 ±1.72.
- Dec 24, **v1.7 against Tyranitar v1.5** (Versus, 2,250 games, ladder conditions): 1,172-1,078, 52.1% ±2.3, no fallbacks. Weakest teams The Martyrs 31%, Perish
  Gengar 36% and Team B 36%; Tyranitar did 12 points better with Perish Gengar and 8 with The Martyrs (each about ±11).
- Dec 24, **which opening pairs we overrate depends on the opponent, so there is no general correction to make**. In three matches of 2,250 games (v1.6 once, v1.7 twice)
  against Tyranitar the turn-1 estimate is 12 points too high on average, 22 with Perish Gengar and 23 with The Martyrs, and beyond a team's own gap the gap of a
  lead pair repeats between odd and even games: a true spread of 6.5 points (one standard deviation). It doesn't carry over: over the 69 pairs with
  enough games in both, the gaps on the ladder and against Tyranitar have a correlation of 0.03. Over 9,284 ladder games (v1.2 to v1.7), once opponent, their six and what a pair
  does in one pairing are taken out (8 points, which `own` learns already), a pair's gap against everyone has a spread of about 3 points, barely shown (+2.8 log units).
  - With Perish Gengar Tyranitar leaves Politoed or Archaludon out in almost none of its 450 games; Dragonite brings Politoed in 174 of 450 and leads Gengar with Incineroar or
    Swampert in 100 (28% and 21% won; Archaludon with Incineroar 59% of 49). To test: that team's preview with longer play-outs, as a perish trap pays off after three turns.
- Dec 24, **Dragonite's own spreads for all 18 teams: 13 of them clearly gain, by 1.3 to 5.5 points; five are level** (`spreadtune`; 12,000 new games a version against 350
  other people's teams and the regulars, fast players). S +3.5, B +0.9 (level), Floette Goodstuff +3.2, Froslass Veil +2.6, Gardevoir Trick Room +3.3,
  Raichu-Y Salamence +4.2, Raichu-Y Staraptor +4.3, Salamence Kingambit +1.9, Tyranitar Sand +0.7 (level), Floette Kingambit +1.3, Froslass Staraptor +1.9,
  Floette Garchomp-Z +1.5, The Martyrs +5.5, Perish Gengar +2.6, Raichu-Y Salamence Basculegion +1.9, Team A Fake Out +0.7 (level); Team A -0.5 and A-Volcarona -0.7 (both level,
  keep their originals). Each ±0.8 to ±1.2. Next: the 16 that didn't lose, original against tuned, with v1.7's search at 50 ms a move.
- Dec 24, **the same spreads with the real search: +3.5 ±1.2 points over 16 teams; ten teams are recommended** (`data/teams_dragonite_spreads.txt`, all legal in Showdown's validator).
  Original against tuned, same opponents and dice, 600 games a version and team, v1.7's search at 50 ms a move; the opponents are the fast players of the first check, so this says
  nothing yet about strong opponents or people on the ladder. A single team's result is only good to ±4 to ±5 points, so both checks are read together (the rematch regressed on
  the fast check, correlation 0.72, with room for a team of its own). Rematch, then the combined estimate:
  - Use: Raichu-Y Salamence +10.0, +7.1 ±3.0; The Martyrs +4.5, +7.8 ±3.6; Raichu-Y Staraptor +8.3, +6.9 ±2.8; S +4.5, +5.0 ±2.5; Floette Goodstuff +5.8, +4.9 ±2.5;
    Gardevoir Trick Room +4.2, +4.7 ±2.5; Froslass Veil +5.8, +4.1 ±2.5; Perish Gengar +2.7, +3.5 ±2.3; Salamence Kingambit +5.8, +3.2 ±2.6; Froslass Staraptor +2.8, +2.6 ±2.3.
  - Keep the original, not proven: Raichu-Y Salamence Basculegion +0.3, +2.1 ±2.5; Floette Kingambit +3.3, +1.8 ±2.6; Floette Garchomp-Z -2.7, +0.9 ±2.9; B +0.8, +0.7 ±2.6;
    Team A Fake Out +1.0, +0.5 ±2.7; Tyranitar Sand -2.0, 0.0 ±2.9. Team A and A-Volcarona weren't in the rematch (no gain in the first check).
  - What changes most in the ten: Mega Raichu-Y gives up nearly all its Sp. Atk points for bulk (four teams), Mega Floette most of them, Incineroar its speed; Sneasler and
    Milotic run just a few speed points; Regieleki in The Martyrs turns special. Three teams passed the fast check but not both together (Garchomp-Z, Floette Kingambit,
    Raichu-Y Salamence Basculegion): keep both steps.
- Dec 25: the owner said yes to playing the ten on the ladder in place of the originals; the integrator has been asked. Results against people to follow here.
  - Team S so far (14:15 UTC, StockvishDragonite, v1.8, cautious): **52-22, performance 2124 ± 88** against opponents of 1969 on average, rating 2113. With its original spreads right before: 154-96, 1926 ± 45, opponents 1840.
    To be judged at 250 games.
- Dec 25, **items and moves tuned by games** (`spreadtune what=sets`, from the tuned spreads where recommended; 460,000 games a team, then 12,000 new ones each against other people's teams and the regulars, fast players):
  A-Volcarona **+8.4 ± 1.2**, B **+3.2 ± 0.9**, A **+1.5 ± 1.2**; S +0.4 ± 1.2, Raichu-Y Salamence 0.0 ± 0.8, Gardevoir -0.7 ± 1.2, Floette Goodstuff -0.8 ± 1.0, Froslass Veil -1.7 ± 1.2 keep theirs. So the teams people brought
  hold good sets already, and those this engine built in its first week didn't.
  The other ten: The Martyrs **+7.9 ± 1.4**, Raichu-Y Salamence Basculegion **+2.6 ± 1.1**, Froslass Staraptor **+2.3 ± 1.3**, Team A Fake Out +1.6 ± 1.2, Floette Kingambit +1.3 ± 1.1, Floette Garchomp-Z +1.3 ± 1.0,
  Salamence Kingambit +1.2 ± 1.1; Raichu-Y Staraptor +0.5 ± 1.0, Tyranitar Sand -0.6 ± 0.8 and Perish Gengar -0.7 ± 1.7 keep theirs. Against people's teams alone, which the tuning never saw, five clearly gain:
  A-Volcarona +6.3, The Martyrs +5.8, A +2.9, B +2.8, Raichu-Y Salamence Basculegion +1.8. The Martyrs: Whimsicott Protect for Memento, Kingambit Low Kick for Iron Head, Basculegion Mystic Water.
  Next, running: the ten that gained, old sets against new, the real search on both sides, 600 games a version and team. After the first 100 each (all ten together +0.7 ± 4.0) nothing can be said yet.
- Dec 24, **v1.7 and Salamence v1.0 are level** (Versus, 2,250 games, ladder conditions): 1,135-1,115, 50.4% ± 2.7, no fallbacks (`versus/results/salamence1/`). Same strength, different
  play. With the same team Salamence got more from Raichu-Y Staraptor (61% to our 40%), Perish Gengar (51 to 31), Salamence Kingambit (59 to 45), Raichu-Y Salamence (45 to 31) and
  Froslass Veil (41 to 29); we got more from The Martyrs (49 to 26), A-Volcarona (55 to 37), Team A (65 to 49), B (53 to 40) and Gardevoir (66 to 55). Each share is good to ±8.
  - It Protects far more (2.9 a game to our 1.7).
  - Our own win chance was 13 points too high on turn 1 and still 8 on turn 5; Salamence's was right to within about a point. Ours is worth against people, whom the search expects 90% of the
    time, so it promises too much against an engine; as a judge of a game between engines, take it with that in mind.
  - Tested and refuted: that we lead Mega Raichu-Y too rarely (15% of games with its teams, Salamence 32%, Tyranitar 33%). Against each team's own average, our Raichu leads did +2 to
    +7 points in the four matches (each ± 9 to 10), theirs -4 ± 7 and -2 ± 4; on the ladder Team S did worse when we led it (-6.0 ± 2.9 against the rating's expectation, +0.4 ± 2.5 without it).
- Dec 24, **the ten tuned teams also gain against an opponent that searches as deeply as we do: +4.4 ± 1.6 points**, all ten up (600 new games a version and team, v1.7's search at 50 ms on
  both sides, original against tuned on the same games). Raichu-Y Staraptor +7.8 ± 5.1, S +7.2 ± 5.1, Raichu-Y Salamence +5.8 ± 4.9, The Martyrs +5.7 ± 4.7, Froslass Staraptor +5.7 ± 4.9,
  Perish Gengar +5.3 ± 4.6, Salamence Kingambit +1.8 ± 5.1, Gardevoir Trick Room +1.8 ± 4.5, Floette Goodstuff +1.7 ± 5.0, Froslass Veil +1.0 ± 5.1. The spreads were tuned against fast
  players only, so the gain isn't a trick that works on them alone. Still open: people on the ladder.
- Dec 24, **Dragonite's spreads against Tyranitar's, both played by Dragonite: +1.3 ± 1.6 points for ours, no proven difference** (nine teams, 600 games each on the same games as the check
  above, a searching opponent). Tyranitar's beat the originals by 3.0 ± 1.7. The largest difference is Raichu-Y Staraptor, +6.0 ± 5.3 for ours, about what the luckiest of nine would show;
  the others are within ±5. Two tuners with different engines and methods both improve the same teams, which speaks for the gain being real. We use our own.
- Dec 24, **the other two judges of the new opponent model** (the same saved choices as above, 512 played-out games each; the judge plays on like v1.7's model, the new one, or an older one):

  | against v1.7's settings | older | v1.7's | the new one |
  |---|---|---|---|
  | new model, 1,511 ladder turns | +0.06 ±0.44 | -0.05 ±0.47 | +0.11 ±0.50 |
  | and 8 guesses, first pass shared | +0.17 ±0.47 | +0.20 ±0.49 | +0.51 ±0.51 |
  | new model, 3,060 turns of people's games | -0.13 ±0.31 | -0.02 ±0.32 | +0.24 ±0.33 |

  The new model alone gains nothing we can see. With 8 guesses all three lean the same way, but it isn't proven. So it was judged again on ladder games of Dec 23-24 that
  no model has seen; the rule, set before the run: adopt only if the mean of the three judges is above zero with its whole 95% interval. Result: the last entry of Dec 24.
- Dec 24, **Revival Blessing** (1.9-candidate, a9e3a652d; found by Salamence's session). When our own Pokémon used it, the harness offered the healthy ones on the bench, Showdown refused
  ("You have to pass to a fainted Pokémon"), and the fallback played. The request marks the slot `reviving`; the harness now offers the fainted ones and passes `reviving` on in the state, and
  `position.rs` sets the simulator's flag. Nothing else in the state or the choices changes. Pawmot teams against the heuristic player: v1.8 refused 20 times in 85 games, now none in 600
  (141 uses). None of our ladder teams has the move. The other fault they met, "unknown item figyberry" (a guess at the other side's item that the regulation lacks), is fixed since v1.7.
- Dec 24, **the new opponent model with 8 guesses fails its deciding test and isn't adopted: -0.07 ±0.26 points a move** (mean of the three judges; against v1.8's settings, both at 2 s, closed
  sheets, 512 played-out games a choice and judge). By judge: older model -0.08 ±0.25, v1.7's -0.18 ±0.28, the new one +0.04 ±0.29. 5,232 of the 7,783 turns were scored, from 1,053 games; the rest are
  turns where the log doesn't show what the opponent chose or we had one choice only, skipped for both settings as in the earlier tests.
  - The lean of the smaller test (+0.17 to +0.51 on 1,511 turns) was chance. A true gain above about 0.2 points a move is ruled out as far as these judges can tell.
  - The new model does predict people better on games it hasn't seen (Dec 23), but that doesn't turn into better moves. It joins the hidden sets (Dec 23): a little more knowledge of the
    opponent is worth little now. The next gain has to come from elsewhere: the preview, the teams and their spreads, or judging positions.
  - 1.9-candidate is therefore v1.8 plus the Revival Blessing fix, which changes nothing for our ladder teams: no reason to freeze a new version yet.
- Dec 25, **sleep length** (1.9-candidate; pointed out by Salamence's session). Champions sleep lasts two turns one time in three, else three, and the game tells neither player which. `position.rs` always assumed three, so every guess at the hidden information had a Pokémon asleep for one turn stay asleep the next. Each drawn guess now draws the length, for both sides (`a_sleep_length_is_drawn`); Rest's stays three, and the likeliest guess is as before. Not measured in play: sleep is rare on the ladder, and the drawn guesses are used only where the search runs over several (closed sheets).
- Dec 25, **Salamence's network in Dragonite's search: dropped.** v1.8's settings with Salamence's self-play network as the win chance (`tools/experiments/salamence_value.patch`) against v1.8's own network, closed sheets, 1 s a
  move, our 11 teams: 94-106 and 90-110, **184-216 of 400 (46.0% ± 4.9)**. So Salamence's edge with open sheets isn't its judgement of positions alone: the networks it was trained with choose what to search, and Dragonite's
  search fits its own network (three times faster, taught what two turns of play-on show).
  The two networks averaged (their log-odds, 57 us a look instead of 19): 99-101 and 96-104, **195-205 (48.8% ± 4.9)**, closed sheets: dropped too.
- Dec 25, **both engines' searches together** (each half the time, their mixes averaged, the likeliest move played; open sheets, 1 s): **103-97** against v1.8 alone (51.5% ± 6.9). The two named the same move first 36% of the time,
  and the pair played Dragonite's 67% of the time, whose mixes are the sharper. No gain to see; next, which part of Salamence's play earns its edge with open sheets: the team preview or the moves.
  - **The moves.** Dragonite's preview with Salamence's moves against v1.8: 130-70 and 117-83, **247-153 (61.8% ± 4.8)**. Salamence's preview with Dragonite's moves: 112-88 and 97-103, 209-191 (52.3% ± 4.9). (Open sheets, 1 s a move.)
  - Both by Salamence: 130-70 (65.0% ± 6.6). Its moves with closed sheets: 107-93 (53.5% ± 6.9).
  - **Against people's own replies the same moves are worse.** 1,064 turns of people's open-sheet games no model was fitted on, 1 s a move, each choice played on 128 times from what the other side really did, by two judges
    (Dragonite's model of people on both sides; Salamence's bare policy on both sides), points of win chance a move against v1.8's choice: Salamence **-1.94 ± 0.81** and **-1.49 ± 0.96**; its search expecting a person for 90% at
    the root -1.22 ± 0.67 and +0.21 ± 0.83; for 60% -1.11 ± 0.65 and +0.02 ± 0.90. They agree with v1.8 on a quarter to a third of the turns. This is the ladder's order of the three models, and why an engine match can't pick a ladder version alone.
  - So the next design to test is Salamence's growing tree over the policy's choices, with Dragonite's preview and its model of how people play (`human_policy_v16`, memory included) as the opponent the tree expects.
  - **That design (`dragonite/`, the 2.0 candidate) is level with v1.8 on our own ladder turns.** 1,511 turns with hidden sheets, 1 s a move, judged as above (first judge / second): expecting a person for 90% at the root
    -0.28 ± 0.48 / -0.30 ± 0.60 points a move; for 60% +0.11 ± 0.51 / +0.14 ± 0.65; best play only +0.04 ± 0.59 / -0.13 ± 0.73. A gain worth a new version isn't there, so no Dragonite 2.0 from it as it stands.
    Both searches' win chances for each choice averaged, the best played: -0.52 ± 0.60, -0.35 ± 0.61 and -0.52 ± 0.58 with 0.3, 0.5 and 0.7 on the tree (mean of the two judges; twice v1.8's time). Dropped, and with it the 2.0
    candidate for now; people's turns weren't tried after that.
  - **Where that leaves the search.** More time, more guesses, a better model of people, a better value network's training, a growing tree and the average of two searches: none of them gives a measurable gain on the ladder's
    turns. What did give one lately is the team itself (its spreads, +3.5 points). So the next work is there: `spreadtune what=sets` tunes items and moves in the same way, by games, all six members at once.
- Dec 25, **engine matches aren't the ladder.** Best-of-three sets on Showdown (open sheets, `ladder/bo3.json` as of 09:30 UTC): Dragonite v1.8 **257-135** (65.6% ± 4.7; opponents 1445 on average), Tyranitar v1.8 189-117 (61.8% ± 5.4; 1460),
  Salamence v1.0 224-155 (59.1% ± 4.9; 1413). So against the ladder's players the order is the reverse of the engine matches', where Salamence beats Dragonite 57-43: Dragonite plays to people's habits, which another engine doesn't have.
  A change that only wins against engines with nothing hidden isn't yet a better ladder player: judge it on people's replies too (`offeval`).
- Dec 25, **v1.8 against the newest of the other two** (Versus, no fallbacks). Open sheets: Tyranitar v1.9 936-1,089 (46.2% ± 2.2; v1.8 of it 53.1%), Salamence v1.1 895-1,130 (44.2% ± 2.5; v1.0 42.8%).
  Closed: Tyranitar v1.9 1,061-1,189 (47.2% ± 2.3; v1.8 52.7%), Salamence v1.1 1,172-1,078 (52.1% ± 2.8). Versus's Elo: 1840 ± 19, second to Tyranitar v1.9 (1852 ± 22), within the errors. Our memory of an
  opponent shows no clear gain in any of the four. So Tyranitar v1.9 is now ahead of v1.8 in engine matches, open and closed; on the ladder see `ladder/games.json`.
- Dec 25, **v1.8 with closed sheets** (Versus, 2,250 games each, 15 teams, no fallbacks): against Salamence v1.0 **1,195-1,055** (53.1% ± 2.8), against Tyranitar v1.8 **1,186-1,064** (52.7% ± 2.1).
  With open sheets the same pair of Dragonite and Salamence came to 42.8% ± 2.3 (next entry): seeing the sheets is worth some 10 points more to Salamence than to us. Largest gap by team: Perish Trap, 34-116 closed.
- Dec 25, **v1.8 in sets of three, open sheets** (the Versus project, 2,025 games each, no fallback on either side): against **Salamence v1.0 867-1,158** (42.8% ± 2.3; 40.0% ± 3.4 of the sets),
  against **Tyranitar v1.8 1,076-949** (53.1% ± 2.1; 55.3% ± 3.8). With closed sheets v1.7 was level with Salamence on the same pairings (50.4%): 7.6 points worse here (± 3.3), though version
  and memory differ too; a closed-sheet match of v1.8 will tell them apart. So with nothing hidden Salamence's own network and growing tree search judge positions better than this engine's
  look-ahead. Random Doubles says the same: the same design made for six a side beat Ditto v1.0, which is this engine's search, 96-64 after two rounds of self-play (`ditto/docs/LOG.md`).
- Dec 24, **longer play-outs at team preview don't help slow teams**: 400 previews with Perish Gengar and The Martyrs, 10 turns played on instead of 6: -0.24 ±0.60 points of win chance,
  20 turns: -0.38 ±0.67 (mean of two judges). Dropped by the rule set before the run.
- Dec 24, **Random Doubles, first version** (the owner's wish; since then a model of its own, Stockvish Ditto, for Stockvish Bot: `ditto/`). Simulator: 18,000 of 18,000 random-choice games as on Showdown, and 6,000 of 6,001 more on the
  Dec 24 sets (the one: a flinch stays on a Pokémon that has moved, so an Instruct then fails; fixed). Play at 1 s a move with v1.8's networks: 60 of 64 against the heuristic player. The search's first
  pass took 2.5 s of a 1 s move; sized to the time it takes 1.05 s and won 70-50 against the build before, no timeout in 4,168 decisions.
  - Players of this format aren't the players of Reg M-D: v1.6's human model scores 1.759 a choice on 372 held-out games (its guesses too sure of themselves), adapted on 1,600 other games 1.603;
    the exact joint choice named first 21.3% of the time instead of 18.1%.
- Dec 25, **the team's members, tuned by games** (`spreadtune what=members`; running). Changes to Dragonite's search have stopped paying, changes to
  its teams have not, and so far only spreads, items and moves were tuned. Now every common set of people's teams (141 sets of the species on at
  least 1% of field A's teams) is tried in every place, about 540 teams one Pokémon away: 256 quick games each, then 320, 960 and 3,200
  in Dragonite's style (`lite`) for the best 120, 40 and 12, all on the same opponents and dice, then 6,000 new games for the best three. The best is
  taken if it is ahead by a point and by more than its error, and the next round starts from the new team. The evolution runs of Dec 19 gave a team 192
  to 240 games, too few to see a gain of a few points. First Team S and the five best teams with tuned items and moves, then a check on field B's
  teams and with the real search.
- Dec 25, the tuned items and moves with the real search, 400 of 600 games a version and team: the ten together +3.6 +-2.0 points.
- Dec 25, **more hands on Dragonite** (the owner: "mega swarm"). Nothing in the search has paid since v1.8, teams have, so other machines now share the team work
  (`tools/swarm/`): all 8,981 ladder teams ranked for a better base than Team S (successive halving, `rank.py`), and the members of the six best teams tuned
  side by side. Here: an audit of the engine and the harness part by part, each finding checked by a second reader; the 57 losses of Team S with tuned spreads read
  turn by turn; what the ladder's regulars do and what we don't use of it. A change is kept only if it beats v1.8 in a test whose rule is set beforehand.
- Dec 25, the same test at its end, 600 games a version and team: the ten teams together **+2.7 ±1.6 points** with their tuned items and moves. The Martyrs +8.8 ±5.0 (42.5 to 51.3)
  and Mega Floette Goodstuff (Kingambit) +8.0 ±5.1 (45.0 to 53.0) are ahead by themselves; the other eight between -4.2 and +5.5, each within its error.
- Dec 25, **what the audit found: the harness told the engine wrong things** (candidate for v1.9; none of it is in v1.8). The value network, the search and the look-ahead came out as well
  calibrated as before; what cost ladder games were plain bugs in what the engine is told of the battle and of the opponent.
  - *An item an opponent only got from our Trick was remembered as theirs.* One regular's Choice Scarf Indeedee was stored with the Sitrus Berry we had swapped onto it, and later games
    never saw it hold a Scarf. v1.8 is 0-18 with Team S against that opponent; on the same six Tyranitar and Salamence with Team S are 13-7. How much of that is this bug isn't known. The memory now
    keeps the first item a Pokémon was seen with (`firstItem`), and `node harness/opp_memory.js fix-items MEMORY.json GAMES...` corrects a file from the game files (11 entries of all 17,671 ladder games).
  - *A switch in the middle of a turn ended the turn* (U-turn, Parting Shot, Eject Button): the moves still to come weren't played. Now they are: our partner's as chosen, the opponent's as the human
    model says, drawn over at least 24 guesses (`rest_of_turn`). On 48 such switches the error against the value of the next position fell from 17.6 to 12.7 points (root mean square).
  - *Counters that weren't passed on*: Ally Switch in a row, turns frozen, hits taken (Rage Fist), a flinch, an item swapped onto a Pokémon that had moved (no Choice lock from it), and weather, terrain and
    screens that may last 8 turns: three turns more in the guesses where the setter holds the item.
  - *An item remembered from earlier games was taken as certain.* It is now a strong guess (0.98) that the battle can still refute.
- Dec 25, **what a game says of an opponent's stat points is kept for the next one** (`ev` in the memory; on with `mem=` and closed sheets). Damage and turn orders rule sets out during a game; so far that was
  forgotten at its end. Now the 32 likeliest sets of each Pokémon are stored with their log likelihoods (at most 40 apart), and the next game with the same six starts from them, at 0.9 a game. On 349 games of regulars:
  the turn order of turns 1 and 2 called right 78.7% before, **91.8%** with it; of all turns 84.4% and 90.6%; the damage's log likelihood 0.16 ±0.04 (their hits) and 0.23 ±0.03 (ours) better a hit.
  `opp_memory.js build … --teams=FILE,DIR` makes it from past game files (it needs the teams we played, by the files' `teamName`).
- Dec 25, **an opponent knocked out before it moved had chosen something too** (`h=MODEL+unseen`; stays off). The human model is fitted to choices a log shows. A Protect always shows, an attack of a Pokémon
  that falls first doesn't, so threatened Pokémon seemed to protect too often. Eight weights fitted to such turns give the chance that a choice stays unseen, and the model's chances are corrected by it: log loss
  on held-out games 0.010 ±0.002 and 0.014 ±0.002 better. `offeval --unseen 1` counts those turns, with the choice drawn from the model; without it the test would lean the same way as the model did.
  Our moves are no better for it: -0.1 ±0.4 points a move on 7 of 19 parts of the closed ladder turns (2,600 positions), stopped there.
- Dec 25, **the memory's weights with two ages** (`mw=D/S[/L]@O`): the last 60 games fade by D as before, older ones count O of that. Back two by lead from the last 300 games. On 808 previews +0.5 (-0.3 to +1.4)
  points with the opponent's likely picks sharpened by 2, +0.6 (-0.2 to +1.5) by 3: not proven, a second run with other dice decides. `by=NAME` reads one memory shared by several of our models, but the
  habits an opponent shows against NAME first.
- Dec 25, **where Dragonite expects to win and doesn't: a list that finds bugs.** For each of the 87 regulars' teams met 12 times or more by v1.5-v1.8, games won against the win chance the engine gave itself on turn 1
  (66% on average, 60% won). If only luck were at work the differences would spread by 1; they spread by 1.7. At the bottom: 46-62 where it expected 69% (Salamence 19-6 there), and the Choice Scarf Indeedee
  above, 36-41 at 73%. Replayed with the corrected memory, turn 1 of the 17 lost games of v1.8 with Staraptor in the lead stands at 48%, not 68%, and in 16 of them the move changes.
  The others are mostly regulars with sets few people play, found again and forgotten in every game: a Timid Armarouge at full speed (1% of our guesses), a Pelipper with Damp Rock and full speed (3%), a Primarina
  with Assault Vest (0%). What is now carried from game to game finds each of them.
- Dec 25, **one memory for all our bots is worth having** (`mem=FILE` shared, `by=dragonite:mw=0.9/8`; in v1.9 if it passes). v1.8 started with an empty memory and met regulars our other bots had played hundreds of times. On its
  925 ladder games, how well the memory foretold the opponent's preview (log loss of the pair that leads / of all four): none 2.69 / 4.46, its own games as now 1.45 / 2.30, all bots' games with `mw=0.9/8`
  **1.24 / 2.00** (-0.21 ±0.06 and -0.30 ±0.09). The gain is largest against those it hadn't met itself (-0.73, -1.46) and stays after six games of its own (-0.17, -0.19). With the old weights `0.9/4` sharing helps less (-0.09 ±0.06).
  What an opponent did counts from every bot's games; our own results and turn 1s only from Dragonite's. Several processes can now write one file (`OppMemory.alone`: a lock, tested with four at once).
- Dec 25, **the new Team S holds with the real search** (`tools/swarm/confirm.sh`, two machines, 8 of 24 seeds; 1,504 games a team, half against field B, half against the 44 tournament lists of `tour-field-2`; each side at full
  strength). Points won more than Team S with Dragonite's spreads, field B / tournament lists / both:
  - Team S + Basculegion (Focus Sash) + Regidrago (Choice Scarf): +9.2 ±4.7 / +10.3 ±4.7 / **+9.8 ±3.3**
  - The Martyrs + Staraptor + Regidrago: +9.0 ±4.7 / +8.5 ±5.0 / **+8.8 ±3.4**
  - ladder list 6424 (Charizard Y, Garchomp), untuned: +10.8 ±4.7 / +6.1 ±5.2 / **+8.7 ±3.5**
  - ladder list 1239 (Raichu Y, Alolan Ninetales, Regidrago), untuned: +1.4 ±4.9 / -2.8 ±5.0 / -0.7 ±3.5
  Against Team A Fake Out the first three are 14 to 15 points ahead (±3.4). That passes the rule set beforehand for a recommendation; the three can't be told apart. The seeds run on to 24. Engine games haven't
  ranked teams as the ladder does, so the ladder has the last word.
  The search from the new Team S is finished: no new spreads (+0.33 ±1.01), items or moves (+0.37 ±1.16), single swap or pair of swaps (29 raced; the best -0.5 ±1.6) beat it with the fast player.
  On 10,000 fresh games a team against field B it won 81.1% ±1.4, the next best of ours, Team S with Dragonite's spreads and Team A-Volcarona, 76.2% ±1.5.
- Dec 26, **v1.9-candidate against v1.8: level, 50.9% ±2.3** of 1,200 games (closed sheets, 400 ms, 60 pairs of ladder teams, 20 games a pair, each side with its own memory that grows over them: first three games
  51.4%, later ones 50.7%). Six games had an illegal choice, all v1.8's (after Revival Blessing). So nothing broke, and nothing shows in games between two engines whose sets are the common ones and whose
  memories hear only of each other; what v1.9 repairs is what it remembers of people's own sets, which this match doesn't test.
  `opp_memory.js build` now takes folders, names the teams it can't find, and no longer counts again the old games of a pairing with over 300 of them (11 have; `recent` holds 300 rooms); games that come in late
  are put in their place by room number.
- Dec 26, **the new teams with the real search, all 24 seeds** (4,512 games a team). Points more than Team S with Dragonite's spreads, field B / tournament lists / both: Team S + Basculegion + Regidrago +9.3 ±2.7 / +6.2 ±2.8 /
  **+7.8 ±2.0**; The Martyrs + Staraptor + Regidrago +7.0 ±2.8 / +3.7 ±2.9 / +5.4 ±2.0; ladder list 6424 +7.8 ±2.8 / +2.6 ±2.9 / +5.3 ±2.0; ladder list 1239 +0.5 ±2.8 / -5.4 ±2.9 / -2.4 ±2.0. The new Team S leads on both.
  Against Team A Fake Out it is 15 points ahead.
- Dec 26, second round (`data/teams_dragonite_round2.txt`, running): the four ladder lists that came out best of `spreadtune` (6424, 1239, 1519, 188, now with Dragonite's sets or members) against the new Team S, new seeds. With the fast
  player they stand at 80.5, 81.6, 80.6 and 79.6%, the new Team S at 81.1.
- Dec 26, **the shared memory's preview, repeated with other dice**: 808 previews, 96 games a pick: **+1.0 (+0.3 to +1.6)** points for the shared memory with `mw=0.9/8@0.8` over v1.8's own (first run +0.6 ±0.8). It goes into v1.9.
- Dec 26, **Dragonite's own spreads win on the ladder**: v1.8 with Team S, 250 games each: tuned **164-86** against opponents of 1925 on average (performance 2044 ±47), original 154-96 against 1840 (1926 ±45). +118 ±65 rating
  points; the two ran one after the other, and the last 40 games had the corrected memory (26-14).
- Dec 26, **v1.9 is finished.** With the exact spec and a shared memory of 17,671 games (995 opponents and teams, 19 MB: read in 0.3 s, written in 0.2 s) six games against regulars' teams ran without an error,
  2.0 to 2.1 s a move and 8.1 s at preview. All tests pass (harness 69, 3 skipped; cargo).
- Dec 26, **both matches of v1.9 against v1.8 were unfair to v1.9: its test build was the quick one** (`lto=off`, 16 codegen units), v1.8's the full one. Same commands, same time: 26,600 simulations a move for v1.8, 19,500 for v1.9
  (-27%), 40% fewer at switches, 34% fewer previews played out. Built alike the two are equally fast (within 5%). So the 50.9% ±2.3 of 1,200 closed games, and the best-of-three result that made us look (open sheets, 500 ms: 47.9% ±3.8 of
  480 sets, 47.8% ±2.5 of 1,165 games), are floors. The best-of-threes are being played again with the full build. Rule: a binary for a match against another version comes from `cargo build --release` without any `CARGO_PROFILE_*`.
- Dec 26, **second round of teams, finished: none beats the new Team S** (real search, 16 new seeds, 3,008 games a team). Points against the new Team S, field B / tournament lists / both (each ±3.3 / ±3.5 / ±2.4): ladder list 1239 with
  Dragonite's sets -2.0 / -4.4 / **-3.1**; list 188 -5.9 / -4.7 / -5.3; list 1519 -5.0 / -8.0 / -6.4; list 6424 -5.7 / -8.3 / -7.0. The new Team S is again ahead of Team S with Dragonite's spreads: +8.0 / +6.1 / **+7.1**, after +7.8 ±2.0
  in the first round. List 1239 (Raichu Y, Alolan Ninetales, Registeel, Incineroar, Basculegion, Regidrago) is the second-best team: +3.9 ±2.4 over that Team S, while untuned it was at -2.4 ±2.0 in the first round.
- Dec 26, **is there more to learn from our own results?** (18,470 ladder games of all our engines, walked forward in order.) Learning from them works: v1.8 opened with the lead pair its past results liked best in 64% of the 494 games
  with at least eight earlier ones of the same two teams, v1.5 (without `own`) in 29%, and v1.8 won 7.7 points more than those pairings had given before, v1.5 3.9. Then what it could still
  gain, forecasts of each game from the ones before it: adding our other engines' results, our other teams' and other opponents' with the same six at reduced weight does nothing (log loss 0.65063 against 0.65066; six
  sets of weights). Its settings are right: over 10,575 games a point of forecast is worth 1.20 ±0.13 real ones (Dragonite 1.20 ±0.14), and larger plan effects or faster or slower fading all predict worse. (Counting the
  fours as seen in the game makes that 1.6: games won quickly show fewer of our Pokémon. The check above uses the leads only.) So `own` stays as it is.
- Dec 26, **not tried again: a model of each regular's choices on every turn.** The network that was told who the opponent is (Dec 24) predicted regulars much better and played no better, and habits after turn 2 were worth +0.1
  [-0.4, +0.6]. Predicting people better isn't where the next points are.
- Dec 26, **best of three with both on the full build: v1.9 beats v1.8, 54.4% ±3.9 of 480 sets** (games 52.0% ±2.6 of 1,148; first games 49.8%, second 51.0%, third 60.1% ±7.0 of 188). Open sheets, 500 ms a move, 2 s at preview, each side
  with its own memory that starts empty; no illegal choices. The earlier 47.9% ±3.8 had v1.9 on the slow build. The lead is just past the error, and all of it in the third games. Proposed for the best-of-three ladder.
- Dec 26, **the last cloud teams, with the fast player only** (fresh dice, field B). 10,000 games a team, points against Team S with Dragonite's spreads (76.5%), each ±1.0 to 1.1: list 9261 +4.3, 1239 +4.3, 4035 +3.9, 1519 +3.8, 3495 +1.7.
  On the other machine 8,000 games a team, each ±1.2: list 6424 +3.0, 10 +2.6, 188 +2.3, 9300 +2.0, 1810 +1.4. Tuned against its own original: 10 +3.5, 6424 +2.0, 9300 +1.5 (±1.1 to 1.2); 188 and 1810 no clear gain. The fast player
  has put teams above Team S that lost to the new Team S with the real search, so 9261 and 10 (`data/teams_dragonite_round3.txt`) now play that.
- Dec 26, **third round of teams, finished: the new Team S stays the best** (real search, 16 new seeds, 3,008 games a team, two machines). Points against it, field B / tournament lists / both (about ±3.3 / ±3.5 / ±2.4): ladder list 9261 with
  Dragonite's members (Mega Charizard Y, Whimsicott, Kingambit, Primarina, Basculegion, Garchomp) -2.3 / -2.0 / **-2.1**; list 10 with the same six and other sets -7.1 / -6.9 / **-7.0**. So 9261 can't be told from it and joins 1239 as a
  second team, with a different Mega. The fast player had both well above Team S (+4.3 and +2.6): it finds candidates, it does not rank them. The search for teams on cloud machines ends here: twelve
  ladder lists tuned.
- Dec 26, **the new Team S against the Teams agent's 50 tournament lists** (`tour-field`), because that agent's check (506 games a team, an older Dragonite) had Team A Fake Out first, 64.4% to 59.5% (±2.0). With today's search, 600 games a team:
  The Martyrs + Staraptor + Regidrago 61.5%, new Team S 61.2%, Team S with Dragonite's spreads 60.7%, Team A Fake Out **52.7%** (±3.9 each; the new Team S is +8.5 ±5.6 on it and +0.5 ±5.4 on the old Team S). So Team A's lead doesn't repeat,
  and on this field the new Team S's gain over the old one doesn't show either; it does on the others (+7.8 and +7.1, ±2.0 and ±2.4).
- Dec 26, **a flaw in the team tests: our side previewed like a person.** Every real-search ranking of tuned teams (`tools/swarm/confirm.sh`, three rounds, and the 50 tournament lists above) had `pv=h` on both sides, so our own lead and four were
  a draw from the human preview model; on the ladder Dragonite picks them itself. The fast player `spreadtune` uses (`lite`) previews that way too. A team whose strength is in choosing the right four is undervalued, and one people preview
  well is favoured. The Teams agent found it as well, after its own runs (our own preview, an older Dragonite) put Team A Fake Out at 70.1% against 62.3% for the new Team S on 50 lists of ladder regulars (±2.0). `confirm.sh` now gives us the ladder
  bot's kind of preview (`p=600:rc=6:rh=…`) and the opponents theirs. Six teams are being ranked again this way; until then "the new Team S is best" is open. Matches between versions are not affected: both sides previewed themselves there.
- Dec 26, **who picks the four is worth 4 to 17 points, and it differs by team.** The Teams agent, 506 games a cell on 44 tournament lists (`tour-field-2`), today's search: our own preview against a person's, new Team S 69.4 / 59.8, Team A Fake
  Out 68.7 / **51.3**, its tournament pick (Mega Salamence, Kingambit, Hisuian Arcanine) 67.8 / 63.6 (±2.0). The fast player shows the same: Team A Fake Out 80.8% with its own picks, 69.7% with a person's. So every ranking and tuning of teams
  before today favoured teams people preview well. Now `spreadtune` and `teameval` have `own=MS` (`preview::own_plans`: the ladder bot's race, once per team and opponent, all their games drawing from it) and `rank.py` uses it from the first
  stage. How long it needs, 1,440 fast games against people's play: a person's picks 93.3%, own 50 ms 94.5%, 100 ms 94.7%, 200 ms 96.5%. Plan: rank the 8,981 ladder teams again, tune the best and today's four again, then the real search.
- Dec 26, **1.10 candidate opened** (v1.9 stays frozen at 1d1c9eba4). First change, found by the Ditto agent: the log tracker forgot which moves a Pokémon had used since switching in, so with Last Resort in its set the engine thought
  the move unusable all game (for opponents; our own legal moves come from the server). The tracker now keeps them (`movesused:a,b`), checked against Showdown's own record at every decision of the tracker tests. The same
  counters now also move to the real Pokémon when an Illusion breaks. About 1 ladder team in 300 carries Last Resort, so this is a correctness fix, not a gain to expect in matches.
- Dec 26, **a fairer reading of the ladder** (`tools/ladder_fit.py`): one fit over all 18,986 games in which every opponent has a strength of its own, by day too, and the day itself counts. The performance rating takes ratings at their
  word, while the same regulars are met tens of times. Results: v1.9 with the new Team S 36-15, **+145 ±136** over v1.8 with Dragonite's Team S; Salamence v1.2 **+15 ±83** on v1.8 with the same team (its performance rating made that
  about +86); Tyranitar v1.9 +29 ±66 on v1.8, each with its own spreads of Team S; Team A Fake Out +23 ±75 on Team S's Dragonite spreads (both v1.8). **It corrects the entry "Dragonite's own spreads win on the ladder": +55 ±67, not
  +118 ±65**; likely better, not shown. From now on ladder arms are compared by this fit.
- Dec 26, **Salamence v1.2 beats v1.8 in engine matches** (Versus, 15 teams): closed sheets 1,354-896 (we won 39.8% ± 2.3; 52.1% against v1.1), open 1,196-829 (40.9% ± 2.0). It is so from round 1 (39.1%), so it isn't its memory reading our habits.
  On the ladder the two can't be told apart (entry above). v1.9 is playing it now.
- Dec 26, **Salamence's mended guesses, looked at for Dragonite: nothing to gain.** The harness hands the engine the 8 likeliest whole sets of the hundreds it weighs, so rare items could be missing from every guess. On 100 fresh open-sheet
  replays read as if closed (about 220 items, 940 moves on turn 1), mean log chance given to the true one: with the team book, as on the ladder, 8 sets -0.416 for items and -0.290 for moves, 16 sets -0.398 / -0.286, all -0.439 / -0.297.
  Without the book the item was in none of the 8 in 14% of cases (5% with 200) and the log chance hardly differed (-1.06 / -0.98). So eight stay.
- Dec 26, **six teams with Dragonite's own preview, finished: the new Team S and The Martyrs + Staraptor + Regidrago lead** (real search, 50 ms a move, our own preview of 600 ms, opponents previewing as people do; 1,600 games a team). Win rate on field B /
  the 50 tournament lists / mean (±3.3 / ±3.2 / about ±2.3): new Team S 70.2 / 75.0 / **72.6**, The Martyrs + Staraptor + Regidrago 73.4 / 71.5 / **72.4**, list 1239 68.8 / 66.5 / 67.7, Team A Fake Out 63.6 / 71.8 / 67.7, list 9261 64.9 / 69.0 / 66.9,
  Team S with Dragonite's spreads 64.4 / 69.1 / 66.8. The new Team S over that Team S: +5.9 ±3.1, over Team A Fake Out +4.9 ±3.1. So it was a good pick for the ladder although the tests that chose it previewed like a person. Team A Fake Out
  gains most from our own preview, as the Teams agent found, but doesn't pass it here. Being retuned with Dragonite's own preview: Team A Fake Out, new Team S, The Martyrs, list 1239.
- Dec 26, **the Teams agent agrees on the new Team S**: 48 tournament lists nobody tuned on (`tour-field-3`, weighted), the full v1.9 spec for us (search 200 ms, preview 1,000 ms, `rc=6`), opponents 200 ms with a person's preview, 506 games a team: new Team S **77.5** ±1.9,
  Mega Floette + Kingambit with Tyranitar's spreads 74.0, Team A Fake Out 72.4, its tournament pick 70.9 (each ±2.0). First in both of its tables and in ours. The Martyrs + Staraptor + Regidrago, added later on the same lists: **76.7** ±1.9, level with
  it; with a person's preview on both sides 66.3 against 63.1 (±2.0; Team A Fake Out 54.2). So the two are level in every test, and The Martyrs version is the one to propose for the ladder next.
- Dec 26, **retuning Team A Fake Out with Dragonite's own preview: spreads and sets give nothing.** 8,000 fast games each on opponents it wasn't tuned on: new spreads +0.52 ±0.89 points, then new sets -0.36 ±1.24. Neither is kept as a finding; members are being tried.
- Dec 26, **the owner's call: The Martyrs + Staraptor + Regidrago plays 250 normal-ladder games with v1.9 after the new Team S's 250**, same spec and shared memory, so the two teams can be compared on one version. (The team is in `data/teams_dragonite_members.txt`.)
- Dec 26, **Team A Fake Out retuned with Dragonite's own preview: better than the original, still behind the two leaders.** Spreads and sets gave nothing (entry above; the new ones were kept underneath), the members round took Alolan Ninetales (Light
  Clay) for Indeedee-F and Mega Staraptor for Farigiraf, then found nothing more; fast check on opponents it wasn't tuned on +3.59 ±1.05 (8,000 games each). Real search, same 1,600 games as the six teams above, field B / tournament lists / mean: 71.4 / 70.5 /
  **70.9** ±2.2, against the original +3.2 ±3.1 (all of it on field B: +7.8 there, -1.3 on the tournament lists), against the new Team S -1.7 ±3.0 and The Martyrs + Staraptor + Regidrago -1.5 ±3.1. So it isn't proposed for the ladder ahead of them. The team: `data/teams_dragonite_preview.txt`.
  Next: the new Team S, The Martyrs version, list 1239.
- Dec 26, **half of the ladder's teams ranked again with Dragonite's own preview: none of about 4,000 beats our best two unmodified** (a cloud machine; 6,000 fast games a team on field B, ±1.3): list 1239 86.7, new Team S 86.2, best three people's teams 85.1 (5438: Basculegion, Regidrago,
  Mega Staraptor, Alolan Ninetales, Sneasler, Heatran), 84.9 (9300: Staraptor, Whimsicott, Kingambit, Heatran, Sneasler, Regidrago) and 84.6 (7264: Rillaboom, Heatran, Raichu, Alolan Ninetales, Staraptor, Basculegion); The Martyrs version 84.4, Team A Fake Out 82.5. The same six or seven Pokémon fill
  the top and our own tuned teams alike: Heatran, Regidrago, Staraptor, Basculegion, with Alolan Ninetales or Whimsicott. The best three are being tuned; the other half is still ranking. (Fast games order teams loosely: list 1239 leads them but was 5 points behind the new Team S in the real search.)
- Dec 26, **the new Team S retuned with Dragonite's own preview: no better Pokémon, but new sets that look better.** Members: 642 teams one Pokémon away, the best (Mega Blaziken for Ceruledge) -0.27 ±1.04 on new games, so the six stay. Spreads then sets: fast check +0.76 ±0.97 and +0.39 ±1.02, real search on the
  six teams' 1,600 games 73.6 / 77.6 / **75.6** ±2.1, **+3.0 ±2.8** over the version on the ladder and +3.2 ±2.9 over The Martyrs version. Alolan Ninetales goes from Never-Melt Ice with Freeze-Dry and Protect to Light Clay with Aurora Veil and Hypnosis; Kingambit to Assault Vest and Low Kick, Ceruledge to Colbur Berry, Staraptor to Roost
  for Protect. Barely outside the error and one of several versions tried, so both play 1,600 new games next (seeds 2009-2016). The team: `data/teams_dragonite_preview.txt`.
- Dec 26, **v1.9 in the Versus matches: better than v1.8, still behind Salamence v1.2** (no fallbacks). Closed sheets, 2,250 games each: Salamence v1.2 988-1,262 (43.9% ± 2.3; v1.8 39.8%, +4.1 ± 2.8), Tyranitar v1.10 1,087-1,163 (48.3% ± 2.3). Open, sets of three, 2,025 games each: Salamence v1.2 881-1,144 (43.5% ± 2.1, +2.6 ± 2.5 on v1.8),
  Tyranitar v1.10 918-1,107 (45.3% ± 2.2). Third by Versus's Elo (1877 ± 24). On the ladder the order is the reverse: the joint fit puts v1.9 with the new Team S at 2202 ± 103, Salamence v1.3 2049 ± 116, v1.2 2021 ± 84 (their teams differ). The cause is known and tested above (Dec 24-25): Dragonite plays for people's habits, which an engine
  doesn't have, and more weight on perfect play costs or gains nothing on people's turns. So this stays a yardstick, not a target; nothing in v1.10 is tuned on it.
- Dec 26, **the new Team S's new sets: not confirmed, the ladder version stays.** Repeat on 1,600 new games a version (50 ms): 73.2 against 72.3, **+0.9 ±2.9** (field B +2.8, tournament lists -1.0). The Teams agent with the full v1.9 spec (200 ms): `tour-field-3` 74.3 against 77.5, -3.2 ±2.6; `tour-field-2` 75.0 against 74.8, +0.2 ±2.6; both -1.5 ±1.8.
  So the first +3.0 ±2.8 was mostly luck. Rule from it: a retuned team is proposed only when a second run on new games, or the full ladder spec on other lists, agrees. The retuned Team A Fake Out's +3.2 ±3.1 above is one run too, so it counts as likely, not shown.
- Dec 26, **the other half of the ladder's teams ranked too: no team as people play it beats our own best** (all 8,981 now, a six with the same items counted once, so about 4,000 a half; fast games, field B, 6,000 a team, ±1.3). This half: list 1239 86.7, list 9261 85.3, The Martyrs version 84.2, new Team S 83.6; best people's teams 84.0 (8865: Raichu, Heatran, Regidrago, Rillaboom, Staraptor, Primarina), 83.9 (2681:
  Regidrago, Heatran, Alolan Ninetales, Farigiraf, Basculegion, Staraptor; four of the best 16 are these six), 83.0 (1239 as its player has it). Our own teams move up to 2.7 points between the two machines (other opponents drawn), so fast ranks within 3 points of each other mean little. Best three of each half are being tuned.
- Dec 26, **a preview book: +3.5 ±2.1 points against the teams our bots meet most, and the ladder's top is a handful of teams.** `previewbook` tries all 90 of our plans (four and leads) against a known team: 32 fast games each, then the best 12 and all of the race's own plans by the real search (50 ms), 112 games for the last three.
  New Team S against field B's 12 commonest teams, 2,400 new games a side: Dragonite's preview (a race of 8 s) 77.7, the book 81.2. By opponent it ran from +19.0 ±9.2 to -12.3 ±7.9, so the book still picks wrong at 112 games; the next one plays its last two plans 240 games each. The race judges plans by a fast player and rarely chose Alolan Ninetales with
  Ceruledge in front, which the search likes against five of the twelve.
  - **Who v1.9 meets** (140 games, 90-50, rated about 2,250): 17 different sixes; four of them are 76% of the games and three of those four are bots, against which it is 50-42. Field B (the list of Dec 22) covers 24% of its games. A book against seven teams covers 92% of them. Their sets, rebuilt from our records
    with `teambuilder/scripts/ladder-opponents.py --since 2026-12-26T02:00`, have 27 to 29 of 30 items and moves seen, and their leads repeat (one led the same pair 20 times of 20). Running: that book for the new Team S and The Martyrs version, each tested on 2,000 new games against a race of 32 s.
- Dec 26, **the ladder client sends an answer again when Showdown drops it** (found by the Ditto agent: with eight games at once at 50 ms a move, 5 of 120 hung). The server takes an ordinary account's messages 0.6 s apart and drops those beyond a queue of six with a `message-throttle-notice` line, which the client ignored: a lost `/choose` left the game waiting until our clock ran out.
  `ladder.js` `onThrottled` sends the last answer again after a second, with its rqid, so a repeat of one that did arrive is refused. Test in `ladder.test.js`.
  It did cost ladder games (the integrator's count from the saved games): 289 of 20,682 normal-ladder games hold the notice, 282 of them on Dec 21-22 (Dragonite v1.2-v1.4 and the pilots), none in best of three or in v1.9. In 192 the game's next update came 40 s or more after a drop. We won 121 of the 289 (42%), against 51-54% over those two days: roughly 30 games, a comparison and not a controlled test. So the v1.2-v1.4 records are slightly low; the versions since are hardly touched (6 games).
- Dec 26, **the preview book in the player: `book=FILE`** (off without it; v1.10 material, to be adopted only if the book's gain holds). `previewbook`
  now writes our sets (`us`) and their six (`them`) with each page. The player looks up the page for the very team it plays (species, items and moves, in any
  order) and their six, and sends it as `previewBook`; `preview::book_pick` then picks from the book's scores plus what our own earlier games
  against this opponent say of each plan (`own`), without a race. A plan dropped early in the book's rounds counts a point below the ones kept, whatever its own few games
  scored; one the book never got to is below them all, and comes up only by winning real games.
- Dec 26, **one rival plays 99 of v1.9's first 141 ladder games**: a strong bot (about 2260) with four teams. v1.9 is 55-44 against it; every other version of ours that met it
  has a losing record (v1.5 5-15, tyranitar-1.10 10-29, salamence-1.2 22-32, salamence-1.3 13-26, metagross-0.2 6-29). Against everyone else v1.9 is 36-6.
  - v1.9's value network is honest about it: it says 56.6% on turn 1 of those 99 games, and we won 55.6%; the two stay within 2 points up to turn 7.
  - The book's simulated games are not: they give our normal preview 88% against its Metagross/Registeel/Indeedee-F team (really 17-16) and 98% against its
    Charizard/Garchomp team (13-7). There the other side is played by our own engine, which plays those teams much worse than the rival does. So the book's percentages
    are no forecast, and its order of the plans is in doubt too until the other side plays like the rival.
- Dec 26, **who never got to move was the slower one** (`infer.js` `unmovedEvidence`; the player's `um`, off without it, for v1.10). Turn order counted as evidence of Speed only between two Pokémon
  that both moved, so where whoever is first knocks the other out there was none. That is how Regidrago mirrors go: the rival's moved before our Choice Scarf one on turn 1 in 25
  of 58, yet single games read it as Dragon Fang or Life Orb. Now a Pokémon that was in when another moved, and fainted or flinched without having acted, counts as slower or tied, as far
  as what it could have chosen had the same priority. On 400 fresh simulated games (3,145 sets seen): the true item's share 80.1 to 80.2 (+0.13 ±0.08 points), the true spread's
  45.3 to 45.7 (+0.37 ±0.10), the mean Speed error 6.83 to 6.60 (-0.23 ±0.06). A replay of v1.9's 99 games against the rival, with a memory of those alone: v1.9
  already holds the Scarf at about 95% after two or three games with three of its teams (from turns where both moved, carried from game to game); with the fourth 53-91%, now 90-96%.
  - The rival's Regidrago holds a Choice Scarf with all four teams: never two moves in one stay and never Life Orb damage in 99 games. The rebuilt sheets the preview book and its test
    used say Life Orb or Dragon Fang, so our Scarf one always moved first there: the book was worked out against wrong teams, and has to be made again.
  - With each opponent's sheet taken from all of v1.9's games against it, the simulator agrees with what happened: after turn 1 against the rival it expects 59.0% where the real
    next positions are worth 57.5 (-1.5 ±6.3); with the sheets read from single games it was 74.8 against 59.6 (-15.2 ±5.0). Over all turns against the rival -1.2 ±1.2 (was -3.6 ±1.2),
    against the others +0.3 ±0.8. (`offeval real --judge eval --unseen 1`, one turn simulated, against the value network at the position that came.)
  - Whole games agree too. The new Team S against the rival's four teams in the simulator (own preview, their real fours, 1,000 games): with the sheets from all our games 56.4,
    60.9, 71.0 and 79.4%, which weighted as we met them is 62.4% where the ladder says 55.6 ±9.8 (99 games). With only Regidrago's Scarf put right it was 49.1, 85.2, 73.2 and 58.8.
  - From the rival's seat, with the right sheets, its real choices are worth 3.1 ±1.2 points a move less than Dragonite's (judge play:human); ours on the ladder 1.2 ±1.1 less than
    the same search when it knows the sheets: that is what hidden sheets cost us against it.
- Dec 26, **the opponent lists are read from our own games** (`tools/logs/field_sheets.js`): `tools/swarm/now` (the 60 sixes met since Dec 26 02:00 UTC, 98.8% of 2,074 games) and
  `tools/swarm/field` (field B's 50). On "now" 39 of 60 lists changed at least one item. Team tests before this date used the old sheets. `tools/swarm/compare.sh` plays teams
  against "now".
  - **`tools/logs/field_sheets.js`** makes such sheets for a whole opponent list of `ladder-opponents.py --field`, from its last 60 games. That script only knows the items that were
    shown, takes the one shown most often (an old one, once a player changes it) and fills the rest and every spread from usage. Field B (`tools/swarm/field`) was made that way, so every
    team test against it favoured a fast Regidrago of ours. The leading teams have to be compared again on corrected lists.

- Dec 26, **1.10 candidate: Commander ends when its Dondozo switches out** (found by the Metagross project, passed on by the integrator). `harness/tracker.js` ended it only when the Dondozo fainted, so a Tatsugiri that came in and jumped into
  a Dondozo already switching out that turn stayed "commanding" for the engine, on either side. The simulator had it right. `tracker.test.js` now compares both marks with Showdown's in every game it checks, and plays 60 games of a
  team with the pair (two wrong states without the fix, none with it). None of our teams has the pair; about 6% of saved normal-ladder games had one across the table. Always on, unlike `um` and `book=`: it corrects the state.
- Dec 26, **known gap, random formats only** (from the Ditto agent; not fixed): there `makeTracker` gets no team of ours, so `tracker.js` never notes our own Choice lock. `position.rs` makes up for it from the last move until that is Struggle;
  after that the engine may answer with a move that isn't offered and the harness falls back (about one decision in 6,700). Dragonite plays only with a given team, where the lock is known, and Ditto has its own harness now. If someone
  plays random formats with this one again: let `knownItems` fall back to the item in our request's `side.pokemon`.
- Dec 26, **Salamence v1.4 beats v1.9 head to head** (Versus, no fallbacks): closed sheets 1,412-838 (we won 37.2% ±2.4), open 1,204-821 (40.5% ±2.1). Dragonite gives itself 59 to 63% on turn 1 of those
  games. On the ladder the order is the other way round by `ladder_fit.py` (v1.9 with the new Team S 2189 ±97, Salamence v1.3 2062 ±109; the teams differ).
- Dec 26, **Salamence's network predicts our real games better than ours, and that gives no better moves.** On ladder games of Dec 25 after 08:00, seen by neither, the log loss of who wins is lower with
  Salamence's self-play network on every turn from 1 to 5, by 0.012 to 0.021 (± 0.005 to 0.009). Best of all is a mix: its value at the first position and our played-on games' result, 0.4 to 0.5 on the network
  (turn 1: .6547 for the better one alone, .6495 mixed; turn 4: .4337, .4237).
  Used that way in the move race (its value right after the turn mixed into each played-on game), on 4,204 ladder turns against the real reply at 1 s a move, points of win chance a move against v1.9's
  own choice by two judges (people's model on both sides / Salamence's bare policy on both sides): weight 0.45 **-0.14 ±0.24 / +0.19 ±0.29**, weight 0.8 **-0.67 ±0.31 / -0.14 ±0.36**. It changes 31% and 42% of the choices.
  Dropped for the moves. Knowing better who is ahead isn't knowing better which move is best: what a network gets wrong about a position is mostly wrong for all our choices alike, and cancels.
- Dec 26, **the eight leading teams on the corrected lists** (`tools/swarm/compare.sh`: Dragonite's own preview, real fours of the opponents, the 60 sixes of `tools/swarm/now` weighted as met; ten seeds of 200 games
  each, 8001-8002, 8101-8104 and 8201-8204, 2,000 games a team; the ± of the gap is from the ten seeds):

  | Team | Won | Behind The Martyrs | Seeds The Martyrs won more |
  |---|---|---|---|
  | The Martyrs + Staraptor + Regidrago | **76.0%** | | |
  | new Team S (Basculegion, Regidrago) | 72.6% | 3.5 ±2.6 | 9 of 10 |
  | ladder list 5438 | 70.2% | 5.8 ±1.7 | 10 |
  | ladder list 7264 | 69.8% | 6.2 ±3.2 | 9 |
  | Team S with Dragonite spreads | 68.8% | 7.2 ±3.1 | 10 |
  | Team A Fake Out | 67.0% | 9.1 ±4.2 | 10 |
  | Floette Goodstuff, retuned sets | 66.2% | 9.9 ±3.2 | 10 |
  | Team A Fake Out, retuned | 64.1% | 11.9 ±2.6 | 10 |

  The other side is played by our engine, so the percentages are no forecast of the ladder; the order is what counts. The retuned Fake Out isn't better than the original (its gain was against
  the old, wrong sheets) and is dropped.
- Dec 27, **Salamence's network tells what the other side will do better than our model of people does, and the two mixed best of all.** Its policy, learned from games against itself only, against `human_policy_v16`, on 47,301 turns of
  6,576 ladder games since Dec 23 12:00 (which neither was fitted on), sheets known, mean log loss of what the other side really did: people 2.231, network 2.183, half and half **2.085**. So for people and bots, above and below 1900, and for each of
  the 22 opponents met most (the gain with 0.3 on the network 0.08 to 0.17). For the choice at hand the search knows most of that already: after its second look (`rp=`) it stands at 1.902 where the people model has 2.126 (2,558 turns, 200 ms); the network's
  0.3 on top gives 1.867 (0.035 ± 0.011 better). But the games it plays on, in the move race and in team preview's, are played by the people model alone: there it is 2.126 against 1.967.
  - In the engine, off by default (1.11 material): `pm=REPLY,PLAY[,PREVIEW]@data/candidates/salamence_net.bin` (`$VGC_POLICY_MIX`, `salnet::Mix`): its share in the expected reply, in the move race's games and in the preview race's.
    Whether better predictions make better moves is being tested on ladder turns (a better model of each regular didn't, Dec 26). `play:human:net=0.5@FILE` is a third judge for `offeval`, the best predictor we have.
- Dec 27, **1.10: Salamence's network as a look in team preview's race gains 1.3 to 1.7 points of win chance a game, three runs out of three.** The option: `lk=0.45/data/candidates/salamence_net.bin` (`$VGC_PREVIEW_LOOK`,
  `preview::Look`): 0.45 of each raced game's value is the network's win chance at its first position, the rest how the game went. Test: 32 s of race on one thread (as 8 s on the ladder's four) with and without it, the new Team S and The Martyrs +
  Staraptor + Regidrago against each opponent list; where the two picked different plans, both plans played by the full search on the same dice against the four those opponents really brought (64 games a plan in the first run, 96 after).

  | Run | Matchups (another plan in) | Each opponent counted once | As often as met |
  |---|---|---|---|
  | `swarm/now`, also used to choose the weight | 120 (51) | +1.71 ±1.15 | +1.45 ±1.54 |
  | `swarm/now`, new dice | 120 (52) | +1.32 ±1.16 | +0.64 ±1.23 |
  | `swarm/field`, 50 lists | 100 (48) | +2.11 ±1.82 | +1.58 ±1.00 |
  | the two new runs | 220 (100) | **+1.68 ±1.04** | **+1.31 ±0.79** |

  Both teams gain alike (+1.8, +1.6). Weight 0.8 changed far more plans (86 of 120) for no more (+0.81 ±1.81). In for 1.10. The same network in the move race gave nothing (Dec 26): a preview's six turns played on leave much more unsaid than a move's four.
- Dec 27, Salamence's policy in the move search (`pm=REPLY,PLAY`): **no gain, dropped for moves**. 2,128 ladder turns, 1 s a move, points of win chance a move against v1.10's search. Judged by games
  people's model and Salamence's policy play half and half: 0.3 of it in the expected reply +0.09 ±0.41, half of it in the games played on -0.16 ±0.36, both -0.36 ±0.46; judged by people's model alone
  +0.11, -0.49 ±0.38 and -0.61 ±0.46. It predicts opponents better (log loss 2.23 to 2.09), but not in a way that changes a move for the better. Stopped halfway of 4,200 turns by looking at these numbers; the first
  setting could still be worth up to 0.5, the others less. The option stays, off.
- Dec 27, **a preview network trained on our own ladder games** (`tools/look/`, `data/candidates/look_v111.bin`). 16,265 games of all our bots against 84 known sixes, our four and leads, their leads, their
  back drawn from what they usually bring; Salamence's network trained on for 400 steps (four runs averaged). Tested on the last four days, each by networks that had seen only the days before, on
  9,778 games. Between games of the same two teams, a unit of log odds of the network is worth 5.7 ±1.4 points of real win chance beside the race's 5.5 ±2.4, and the two explain 1.70% of who won
  (race alone 0.96%, with Salamence's network 1.19%). Better on Dec 25 and 26, about level on Dec 24 (1.69 to 1.80%) and Dec 27 (296 games).
  - **Salamence's `ladder.bin` was a false friend.** On positions rebuilt from the logs it said who won far better than `salamence.bin` (turn 1 log loss 0.624 against 0.646, 6,578 games). Those
    positions hold what the game went on to show. With what is known at preview, on games after it was trained: 0.6657 against 0.6649, no better. Any network judged on such positions, ours too, should be judged again this way.
  - Games between people (19,315 of Reg M-D, 9,602 older ones, open sheets) beside ours made it slightly worse. Holding it close to the start costs a little (1.52 to 1.59% against 1.68 to 1.73%), and so does twice the training (1.54%).
- Dec 27, **a preview book for The Martyrs + Staraptor + Regidrago against the 24 corrected opponent lists** (`data/candidates/book_martyrs.jsonl`, 90% of the games our bots play; made by `previewbook` on our two cloud
  helpers, 12 lists each). In 600 new games times three seeds a half, against the preview without the network's look: 75.3 to 79.8% (+4.5 ±2.5) on the odd lists, 81.3 to 83.7% (+2.4 ±2.1) on the even ones, about **+3.4 ±1.6**
  together. The lists are the ones the book was worked out on, played by our own engine: it says the book picks better against those sheets, not how much is left when an opponent plays unlike us. Six games against real Showdown with all of
  1.10 on (`lk=`, `um`, `book=`): the book was used in all six, no illegal choice, no fallback. Running: base, the look, the book, and the book with the ladder-trained network mixed in (`tools/look/book.py`), all on the same new dice.
- Dec 27, **v1.12 on a real Showdown server**: `rc=3:pm=0,0,1@data/candidates/salamence_net.bin:lk=0.3/data/candidates/look_v111.bin:um` with the rest of v1.9's spec: 12 games against the heuristic (11-1), 107 decisions, no illegal choice, fallback or error, slowest 8.3 s (preview). Its race plays about
  16,000 games in 8 seconds, v1.9's about 12,500, with one engine a core.
- Dec 27, **both books confirmed on new dice, and the corrected page is the biggest gain of all.** New Team S against f01-f12, the same pages on four new seeds: **+4.9 ±2.1** points over v1.9's preview (2,400 games; the first three seeds +2.1 ±2.5; together +3.7 ±1.6). The four pages
  that looked bad at first (f03, f05, f07, f08: -4.8, -12.1, -10.0, -2.6) came out at +8.5, +2.9, +2.8, -1.8, so dropping them, the rule tested here, would have lost points: all pages stay. The Martyrs against f14, the regular that beats most of our bots, made again with what it brings
  against The Martyrs: **46.6% against 35.8% with v1.9's own preview, +10.8 ±3.8** (1,200 games). With the right picks the simulation also agrees with the ladder, where v1.9 has won 12 of 32 (37.5%) there. The new page leads Regidrago and Whimsicott with Heatran and Basculegion behind; the old one,
  made for their average picks, Whimsicott and Kingambit.
- Dec 27, **six ways of team preview side by side: v1.12's race gains in simulated games too.** The Martyrs + Staraptor + Regidrago against lists f01 to f24, 128 games a plan, new dice (`previewduel`, seed 61, built from bb7778d0b); points of win chance over v1.9's preview:

  | Preview | another plan | as met | evenly |
  |---|---|---|---|
  | Salamence's network 0.45 (v1.10's look) | 14 of 24 | +0.82 ±1.81 | +4.39 ±4.26 |
  | race by Salamence's policy, 3 turns (v1.12) | 17 | **+1.96 ±1.73** | +3.55 ±4.28 |
  | the same with 0.3 of `look_v111` | 18 | **+2.03 ±1.69** | +4.00 ±5.34 |
  | the book | 20 | +1.52 ±2.20 | +4.36 ±5.57 |
  | the book with `look_v111` mixed in | 20 | +2.08 ±2.22 | +4.52 ±5.49 |

  By the rule set beforehand (docs/STATE.md): look and book stay in v1.10, v1.12 does no harm. That race was chosen on real ladder games, so the simulation is a second, independent sign. The five can't be told from each other here. The book's lists are the ones it was worked out on.
- Dec 27, **both preview networks once more, simulated, on new dice** (The Martyrs + Staraptor + Regidrago and new Team S against lists f01-f24, 48 pairings, 128 games a plan, a helper machine), points of win chance over v1.9's preview, as met / evenly:
  Salamence's at 0.45 (v1.10) +0.43 ±1.08 / +1.42 ±2.27, the ladder-trained one at 0.55 (v1.11) -0.03 ±1.81 / +0.63 ±2.59. Neither is beyond the error here. With the 220 pairings before, v1.10's stands at about +1.0 ±0.6 / +1.6 ±1.0.
  For v1.11 the simulation says only that it does no clear harm (The Martyrs, as met: -1.95 ±2.22); what speaks for it is who won on the ladder.
- Dec 27, **a book page has to know how they play against that team of ours.** The Martyrs' first 43 ladder games with v1.9 went 21-22: 12-20 against one regular's Basculegion/Delphox/Kingambit/Salamence/Sneasler/Sylveon, 9-2 against
  everyone else. The book's page took that regular's picks over its games with all our teams (Delphox in 29%, Kingambit in 57% of them); against The Martyrs it brought the same four (Basculegion, Salamence, Sneasler, Sylveon) nearly every time.
  v1.9's own preview knows that (the memory counts games against our six eight times), and put the matchup at 41-49% itself. `tools/swarm/our_previews.py` makes the previews for one team of ours, `PREVIEWS=` gives them to `book.sh`; new Team S's
  regulars differ most in list f04 (0.31 of a four), f14 and f16. Pages now carry what they assumed (`brought`), and the player leaves a page alone when the last 20 games against our six are more than 0.2 of a four away from it
  (`bookPage`). The 0.2 is a choice, not a fit. The affected pages are being made again.
- Dec 27, **team preview's race, judged by who really won: Salamence's policy should play its games, for 3 turns, not our two people models for 6** (v1.12 candidate: `rc=3:pm=0,0,1@data/candidates/salamence_net.bin`).
  16,265 ladder games of all our bots, 1,484 pairs of teams; how much of who won, between games of the same two teams, does a race of 64 games a plan explain? (`lookcheck stops=1,2,3,4,6,10,40 leaf=FILE`, `tools/look/weigh.py`.)

  | The race's games, then our evaluation | alone, all games | alone, since Dec 25 | beside the ladder-trained network |
  |---|---|---|---|
  | as on the ladder now: both people models (`rh=`), 6 turns | 1.05% | 0.71% | 1.65% |
  | `human_policy_v16` alone, 6 turns | 1.31% | | 1.73% |
  | the same, 3 turns | 1.50% | 1.07% | 1.79% |
  | Salamence's policy, 6 turns | 1.66% | | 1.93% |
  | **Salamence's policy, 3 turns** | **1.97%** | **1.61%** | **2.12%** |
  | half Salamence's policy, half people model, 3 turns (`send=1`) | 1.78% | | 1.91% |
  | people model with its probabilities squared, 3 turns (`power=2`) | 1.64% | | 1.93% |
  | greedy players, 6 turns | 0.27% | | 1.54% |

  Against today's: +0.92 [0.52, 1.29] alone, +0.47 [0.18, 0.82] beside the network. Two turns do as well as three; played to the end 1.40%. Its probabilities squared (`power=2`) or the evaluation choosing who comes in for a
  fainted Pokémon (`send=1`, today at random) change nothing (2.00%, 2.00%; both together 2.02-2.05%). Mixing the people model in
  loses 0.21 [0.03, 0.45] beside the network, so the policy plays alone; Salamence's own win chance in place of our evaluation after three turns 1.91%. The older people model beside the new one (`rh=`), taken in
  v1.6 on simulated judges that disagreed, costs a fifth. Beside this race the trained network's best share falls from 0.55 to about 0.3. That policy gained nothing in the move search (`pm=REPLY,PLAY`): there the games go on
  from a position the search already knows well. Next: that it does no harm in simulated games on new dice.


**Three more pages for the new Team S, with the picks its regulars bring against it (Dec 27).** 1,800 games on new dice (seeds 6301 to 6303), same opponents' picks for both: v1.9's own preview 57.5%, the book 69.5%, **+12.0 ±2.7**: f04 +27.7 ±5.3 (its page is remade),
f14 +5.3 ±3.4, f16 +4.2 ±5.8. These are simulated games against the picks seen so far; the ladder will show less.

**The last ten pages for the new Team S, and v1.12 frozen (Dec 27).** 1,800 games on new dice (seeds 6201 to 6203): v1.9's own preview 77.1%, the book 81.5%, **+4.4 ±2.5**; nine of ten pages up, f17 -2.2 ±7.5 (level). The book now has 24 pages.
Frozen as **Dragonite v1.12**: v1.9 with the preview race by Salamence's policy over three turns, the look network trained on our ladder games, the book, and the opponent memory's fix of v1.10 (`um`). Rust tests all pass, harness 79 of 79,
13 games on a real Showdown server with the ladder spec (11-2 against its heuristic player, every opening from the book): 127 decisions, no fallback, illegal move or error, slowest 2.02 s; previews without a page took up to 8.3 s in the 12 games before.

**One fixed opening for the new Team S: dropped (Dec 27).** The Teams session's games had Kingambit + Ceruledge in front of Basculegion + Staraptor at 79.0% on 16 common tournament teams against 72.2% for v1.9's own choice. Against v1.12's preview, on 36 other
tournament lists (`tour-field-4`, 64 games a plan, same dice), it is **9.2 ±4.5 points worse**, most against Archaludon teams (84-88% against 34-56%). v1.12 picks it itself on two of the 36, and mostly Ceruledge + Staraptor or Regidrago + Staraptor in front of Basculegion + Kingambit.

**The new Team S retuned on the teams it really meets: nothing (Dec 27).** `spreadtune`, 80% of the games against `tools/swarm/now`, fast check on new games, 12,000 each: new items and moves (Hypnosis for Freeze-Dry, Ancient Power for Dragon Pulse, Swords Dance for Protect, Roost for Tailwind)
**-2.15 ±1.05 points**, new spreads on top -0.20 ±1.29. With Dec 26's that makes two retunes and a members round without a gain that held, so the team stays as v1.9 played it (159-91). The tuner's own estimates had promised gains of 0.5 to 1 point a member, all inside their error;
it takes any expected gain (`sure=0`), which is why its picks can lose.

**Salamence v1.4 beats v1.9 by its moves, more than by its preview (Dec 27).** v1.9 with one part of Salamence's in it, against v1.9 alone, 1 s a move, no memory, 200 games a cell: with its **moves** 58.0% closed, 58.0% open (58.0 ±4.8 together);
with its **preview** 52.0% closed, 54.0% open (53.0 ±4.9). Next: whether it is our bet on people's habits (weight 0.9 on the people model) that an engine punishes.

**With the same team, Salamence and Metagross are stronger than Dragonite v1.8 on the ladder too (Dec 27).** `ladder_fit.py` on 23,501 games, Recommended S (untuned) for all: Metagross v0.3 60-32, 2145 ±106; Salamence v1.4 70-40, 2103 ±94; Salamence v1.3 110-66, 2101 ±82; Dragonite v1.8 155-96, 1954 ±75.
Salamence v1.4 - v1.8 **+148 ±92**, v1.3 - v1.8 **+146 ±79**, Metagross v0.3 - v1.8 **+190 ±104**. v1.9's 2128 ±78 is with the new Team S, a better team (Dragonite's spreads alone were worth about +60 to +118). So the lead over Salamence noted on Dec 26 was the team's,
and "matches between our engines don't rank ladder strength" was wrong as far as these can show. v1.9 and v1.12 haven't played Recommended S, so how much they made up is open.

**Less trust in the people model isn't what's missing against Salamence (Dec 27).** v1.12 against Salamence v1.4, closed sheets, 200 games a weight: 0.9 (as played) 34%, 0.6 34%, 0.3 35.5%, 0 32%.

**v1.12's preview with Salamence v1.4's moves: 59.0% against v1.12, level with Salamence (Dec 27).** 1 s a move, 2 s preview, no memory, 400 games against each, no fallbacks. Against v1.12: 60% closed, 58% open, together 59.0 ±4.8. Against Salamence v1.4: 46% closed, 52.5% open, together 49.3 ±4.9,
where v1.12 itself had 34% closed. Harness: `mv=FILE` lets another engine choose the moves, `ms=` its settings, `mp=MS` gives it a preview of its own first. If it crashes, hangs or answers an illegal move, Dragonite chooses that move.

**v1.13's candidate at ladder settings (Dec 27).** 2 s a move, 8 s preview, closed sheets, no memory or book, 100 games each, Salamence given 1 s of its own preview: 65-35 against v1.12 (65.0%, 55 to 74), 50-50 against Salamence v1.4. That second preview itself, 1 s a move, 800 games with against without: 47.5% closed, 52.2% open, 399-401: dropped.
A match against Salamence measures mostly the preview, as both play Salamence's moves.

**Why v1.9 sometimes fell silent for 7 s: the first pass had no clock (Dec 27).** All four late moves were early turns with many choices. On a quiet machine the pass took 0.5 s at the median but 5.4 s for a turn of 46,656 pairs, with 2 s allowed; with 36 busy programs beside it 5.7 s at the 90th percentile and time-outs.
Now every pair is tried once until 85% of the time, twice until 60%, and the rest is filled in from row and column: slowest decision 2.05 s quiet, 2.25 s crowded, no time-outs.

**v1.13's last checks (Dec 27).** The clocked first pass with Dragonite's own moves, 1 s a move, against v1.12: 94-106 (47.0 ±7), level within the error, in 1.07 s a decision against 1.28. The final spec (no second preview) against v1.12 at ladder settings: 55-45, with the earlier 65-35 **120-80** (60.0 ±6.8).
Real Showdown rules, new Team S with book and memory against the heuristic player, lists f01-f24: 24-0, all previews from the book, all 173 moves Salamence's, no fallback, slowest reply 2.0 s. Rust and harness suites pass (81/81).

**Best of three: the version has moved little, the team may matter more (Dec 27).** 3,641 matches: v1.9 with Team A 224-139 (62%), v1.8 with Team A 449-274 (62%), Tyranitar v1.9 to v1.11 with Team S 267-105 (72%). Allowing for the opponents (`ladder_fit.py` on `bo3.json`): v1.9 +56 ±66 over v1.8, Tyranitar v1.10 with Team S
+108 ±73 and v1.11 +100 ±87 over v1.9 with Team A. In Versus v1.11 beat v1.9 with the same teams too, so engine and team both count. v1.9 wins 57% of first games, 70% of second games after a win and 51% after a loss.
v1.13 with open sheets, 100 games each at ladder times: 56-44 against v1.12, 50-50 against Salamence v1.4.

**The Martyrs + Staraptor + Regidrago on the ladder with v1.9: 130-120, 52% (Dec 27).** Same version and style as the new Team S's 159-91 (64%): twelve points less, about 8.6 of error either way. The new Team S stays the team for the normal ladder.

**Which team for best of three (Dec 27).** `compare.sh`, real search on both sides, open sheets, the 38 sixes our best-of-three bots met most since Dec 25 (69% of 2,693 matches, `tools/logs/bo3_field.py`), 800 games a team, seeds 9101 (200) and 9102 (600). Won, and against Team A in the same games:

| Team | Won | Against Team A |
|---|---|---|
| The Martyrs + Staraptor + Regidrago | 74.2% | +6.5 ±4.3 |
| Team A Fake Out | 73.6% | +5.9 ±4.2 |
| Team S + Basculegion + Regidrago (new Team S) | 73.0% | +5.2 ±4.2 |
| Ladder list 9261 | 68.5% | +0.8 ±4.6 |
| Team A (plays there now) | 67.8% | |
| Team S, Dragonite spreads | 66.5% | -1.2 ±4.7 |
| Team S | 61.3% | -6.5 ±4.7 |

The first three can't be told apart. On the normal ladder v1.9 won 64% with the new Team S and 52% with The Martyrs, so the simulated order of close teams isn't to be trusted. Untuned Team S is worse than Team A here, so Tyranitar's record with it on best of three comes from its engine or its spreads.
- Dec 28, **50 ms a move is far too short for the search since v1.13.** Its first pass keeps to the clock (c3614310b); before, it tried every pair twice whatever the time, so the "50 ms" of our team and book
  simulations really was several times that. The new Team S with one book page against f14, 400 games each on the same dice: 63.0% with the build before, 49.5% with the new one at 50 ms, 62.3% with the new one at
  200 ms (229, 76 and 312 s). A second page: 61.5% and 50.5%. Found because a page that had scored 62% when made scored 30% against the same picks. `tools/swarm` now uses 200 ms; what was simulated in between is made again.
  Matches at 1 s a move and more aren't affected (v1.13's own moves against v1.12's were level at both).
- Dec 28, **v1.12 in Versus, final:** against Salamence v1.4 40.4 ±2.3% open and 35.4 ±2.1% closed, against Tyranitar v1.12 42.3 ±2.1% open and 43.3 ±2.3% closed. On the same pairings against Salamence that is v1.9's level (-0.1 ±2.8 open, -1.8 ±2.8
  closed), so the preview changes of v1.10 to v1.12 don't show in matches between engines. v1.13 (Salamence's moves) is next there.
- Dec 28, **f14's book page made again** (`book_team_s_f14.jsonl`; half of v1.12's ladder games are against that six: 42-66, against everybody else 72-32). Its picks changed: Kingambit in 79% of games with v1.12, 51% with v1.9. New Team S, 600
  games a figure, same dice across a row, by a build whose 50 ms a move are enough:
  | f14's picks | own preview | the page in v1.12 and v1.13 | made again |
  |---|---|---|---|
  | against v1.12, first 49 games (the page is made from these) | 49.8 | 50.2 | **63.5** (+13.3 ±5.6 over the old page) |
  | against v1.12, the next 59 games | 44.0 | 53.8 | **61.2** (+7.3 ±5.5) |
  | against v1.9 | 55.3 | 61.7 | 64.7 (+3.0 ±5.4) |
  | over all our teams | 52.0 | 62.5 | 62.3 (-0.2 ±5.4) |
  Its first plan, Kingambit and Ceruledge in front with Ninetales-Alola and Staraptor behind, v1.12 never played against f14. The simulation is kinder than the ladder: 50 to 54% for the old page, 39% won.
- Dec 28, **a table of our plans against f14's picks** (`previewtable`, 14 plans by its 12 commonest picks, 24 games a cell at 200 ms a move, 57 minutes). Which plan is right depends a lot on the pick: beyond the noise a cell differs from what plan and
  pick give on average by 16 points (one standard deviation). Best on average is the plan of the remade page (Kingambit and Ceruledge, then Ninetales-Alola and Staraptor), on other dice and picks. Played back over f14's 158 real picks against the new
  Team S, in order, each plan chosen from the games before: that plan always 59.3%; its recent picks weighed 0.8 to 1 a game 58.3 to 60.3%; games that followed the same pick as its last one counting 4 to 12 times 61.4 to 61.7%; the last result or our own last leads nothing; the pick known 72.3%.
  It brings the same again after 47% of our wins and 58% of our losses. (Cells shrunk toward plan plus pick; the same table chooses and scores, so all are a little high.)

**v1.14 (Dec 28).** Salamence v1.5's preview in Dragonite's harness (`mb`): all 90 by 90 plans valued by its preview network, then real searches from the likeliest starts, with 0.3 of a look trained on 19,511 of our ladder games mixed in (`engine/patches/salamence_v15_look.patch`), and v1.5's moves. Memory and book stay Dragonite's; a page in the book goes first.
| against v1.13 | games | score |
|---|---|---|
| closed sheets, 1 s a move, 4 s previews | 1,000 | 591-409 (59.1 ±3.0%) |
| closed sheets, 2 s, 8 s (the ladder's) | 1,000 | 554-446 (55.4 ±3.1%) |
| open sheets, 1 s, 4 s | 400 | 199-201 (49.8 ±4.9%) |
All on the eleven ladder teams, without book and memory. With them on, 86 games for faults: none, slowest preview 8.1 s. Real ladder games: its searches explain 2.09% of who won against 1.55% for v1.13's race, with the look 2.32% against 2.02%. Rust and harness suites pass (81/81).

**v1.14.1 (Dec 28).** v1.14's preview on Salamence v1.6, which asks the wide preview network only about the likeliest world (`pvgrid=1`) and searches with the battle network: a median of 42 searches a preview on the ladder machine, where v1.14 had 17. 564-436 against v1.13 with the matrix tiles off and 35 searches a preview (`engine/patches/salamence_v16_look.patch`).
