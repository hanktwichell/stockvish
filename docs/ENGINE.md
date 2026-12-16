# The engine: how it plays, how to run it, how strong it is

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
| `go movetime MS [threads N] [dets K]` | `info ...`, `bestmove <Showdown choice>`, `policy [{"choice","p"}...]` |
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
heuristic).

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
  data/usage_chaos.json + teams/real -> data/usage.json), and team building runs on a pool with their 163 sets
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
