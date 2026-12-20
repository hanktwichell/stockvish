# Design: direction, choices, plans

A living document (agent 1). It says where the engine is going, why it is built the way it is, and what comes next.
Measurements behind each choice are in `docs/ENGINE.md`'s log (by date); the current state is in `docs/STATUS.md`.
Update it when a choice changes or a plan is done.

## Direction

The engine is "Stockfish for Reg M-D doubles": given a position it says what to do, given the meta it says what to
bring. Strength is measured the way chess engines measure it: paired games (the same teams and seeds, each side
played by each player in turn) against fixed opponents, in our simulator for volume and in Showdown's own for the
final word. Every change has to win games, not just look better on a proxy (a better-predicting model that wins
nothing is not adopted: see the human model with embeddings, Dec 18).

Goal 4 (Champion rank on Pokémon Champions) is reached by the owner playing with `tools/advise.py`, not by a bot:
the engine can't drive the Switch, and a bot on Showdown's rated ladder breaks Showdown's rules. So the engine's
real opponents are people, and the design leans toward beating people, not only toward equilibrium.

## Choices, and why

### A simulator of our own, checked against Showdown

`src/sim` reimplements Showdown's Champions mod in Rust (~9,000 self-play games a second) because search, team
building and training all need millions of games. Showdown stays the reference: `difftrace` + `tools/difftest.js`
replay the same choices in both simulators under a fixed RNG and stop at the first difference. Every mechanic is
matched to Showdown's code, quirks included, unless matching would be wrong in real play (the few left are listed in
`docs/SIM_FIDELITY.md`). Coverage fuzzing (`tools/fuzz_teams.py`, with `FOCUS` weights) reaches the rarely played
moves, abilities and items the real teams never use.

### One turn as a matrix game, not a deep tree

Both players choose at once, so each turn is a simultaneous-move game: the engine scores every pair of joint
choices (playouts and the value network), solves for a mixed strategy by regret matching, and looks two turns ahead
only on the pairs that matter. Deeper or longer search measured within a few dozen Elo (25 times the time: +14),
because between two near-equilibrium players the dice and the matchup decide what's left. Time goes into the
evaluation and into modelling the opponent instead.

### Play the person, not the equilibrium

The opponent is assumed to play like the human-habits model 90% of the time and its best reply otherwise
(`hp=0.9`). Against people-like play that is worth far more than equilibrium play (75.8% to 85.8% against the
heuristic player), at the price of being exploitable by someone who reads the engine; `VGC_ADAPT=1` trades 2.5
points for safety and is the fallback if a real opponent exploits it.

### Hidden information by determinization from the meta's real sets

On closed sheets the engine fills each unknown set by drawing from usage priors narrowed by what has been revealed,
and plays one strategy against several draws. The priors matter more than the inference: blending in the 8,981 Reg
M-D ladder teams from open-sheet Bo3 replays was worth +33 Elo, and reading their natures +25 (Dec 20), against
+16 for knowing the opponent's exact sets. So the priors are kept close to the current meta: refresh them from new
replays (`tools/logs/`) whenever the meta moves.

### Teams: evolve against the meta, scored by a strong player

`teambuild` evolves teams of pool sets under the format's clauses. Three lessons fixed how it runs now:

- The fitness player must be the search player. The quick player rated team S and the Volcarona teams alike
  (~75%); the search player separates them (82-86% against 77%). Cheap fitness picks the wrong winners.
- No hall of fame for ladder teams. Scoring against earlier winners chases a cycle (the Volcarona / Trick Room
  family beats S, S beats the meta) that the ladder doesn't play: Volcarona is on 2.7% of ladder teams. The
  gauntlet is the meta: tournament teams and rated ladder teams (`hof=0`).
- Spreads: fast and full attack unless games say otherwise. Calc-picked bulk (1v1 races) lost in paired games.
- Real teams are candidates too. The best team found so far (S) came from screening real ladder teams, not from
  evolution. The builder refines around such teams (`start=`); a screen of the rated ladder teams with the search
  player is the first step of any new team search.

Compare teams only within one run of paired games: across seeds a team's score against the ladder set moved by up
to 7 points (S: 86%, 79%, 82%), more than the printed interval.

### An analysis tool, not only a player

The engine is also meant to be what people use to look back at a game, as chess players run a game through Stockfish:
`review` gives every turn's win chance and grades each choice by the win chance it gave up. Its core is in the
library (`src/review.rs`) so the same code runs as a command (`tools/review.py`), a JSON feed, and in the browser as
WebAssembly (`web/`: single-threaded, the log read and valued on the page, nothing uploaded). A review is only as
good as its evaluation, so it is checked the way the engine is: calibration of its win chances on held-out games,
winners against losers, and disputed verdicts settled by playouts (`examples/probe.rs`). Each wrong verdict found that
way is a bug report against the evaluation (Dec 20: weather turns were missing from the value network's inputs).

### Data from people, carefully

Human games come from public Showdown logs and replays (VGC-Bench's Reg M-A/M-B, and Reg M-D Bo3 replays fetched
with `tools/logs/fetch_replays.py`, bots left out). Downloaded files are untrusted: kept in their own directories,
read with `python3 -I`, never executed. Ladder players are numbered, not named, in what the repo keeps
(`teams/ladder`).

## Plans

In the order they're likely to pay:

1. **Screen the rated ladder teams with the search player** (running, Dec 20): 1,157 teams rated 1200+, 48 games
   each against the build gauntlet; the best 30 again at 600 paired games beside S. Any that beats S on both the
   tournament and the ladder sets becomes a candidate, then a `teambuild start=` refinement with `hof=0`.
2. **Stat points for team S** (done, Dec 20: S keeps its spreads). Games can't resolve a spread's 1-2 points
   inside a team build's noise, so spreads were proposed by calcs: `spreadopt` scores every spread and nature of one
   member by 1v1 races against the meta's sets. Its proposals all traded attack for bulk, and in paired games none
   gained on both the ladder and the tournament teams (`docs/ENGINE.md`, Dec 20); bulky Raichu lost six points.
   Lesson: in doubles, speed and damage (two Pokémon focusing one) beat 1v1 bulk; a spread model would have to play
   2v2 exchanges to be trusted. Next for spreads, only if a team needs it: a 2v2 race (both attackers into one
   target, both foes into one of ours) as the proposer, games as the judge.
3. **Refit the human model on Reg M-D** (low priority). 18,423 Bo3 replays are now on hand; the model fitted on M-B
   predicts M-D as well as M-B (1.733 per choice), and a 2% better prediction (the embeddings, Dec 18) won nothing
   in play, so a refit is unlikely to pay. Worth it only if live play shows the engine misreading M-D habits (Mega
   Raichu Y, Regidrago, the Regis). The pipeline: `tools/logs/ingest.js`, `logacts`, `tools/train/fit_human_mlp.py`,
   then `fit_pairs.py`.
4. **Value network on M-D human positions** (under way, Dec 20). Fine-tuned on the 121k M-D ladder positions it
   predicts held-out M-D results better (log loss 0.441 against 0.470, accuracy 78.4% against 75.3%) and plays even
   with gen 2 in self-play (505-495). The review found the network blind to how long weather and terrain last; the
   inputs now carry both, and a network trained on regenerated data (all human positions plus 150,000 M-D
   self-play games) is next, gated on held-out M-D positions, the probe verdicts and arena games.
8. **The review as a public tool.** Publish the web page; then judge it on more disputed verdicts (probe playouts
   on a sample of its blunder calls) and report its agreement rate beside the calibration.
5. **Team choice as a game.** Teams beat each other in cycles (S beats A 84%, the Volcarona family beats S 62%). For
   a known field (a tournament's likely teams, the ladder's mix) choose the team, or a mix of teams for a Bo3 set,
   by solving the matrix of team-against-team scores rather than by one gauntlet average.
6. **Keep the meta current.** `tools/logs/refresh_meta.sh CACHE` (Dec 20) fetches the new Bo3 replays and rebuilds
   the ladder teams, the priors and the set pool in one go; run it weekly, then recheck the recommended teams
   against the new ladder teams (a held-out half, paired games beside S).
7. **Live play.** Games against people (the owner on Champions with `advise.py`, or Showdown with the owner's
   go-ahead and account) are the measurement self-play can't give; their logs then refit the human model and the
   value network.
