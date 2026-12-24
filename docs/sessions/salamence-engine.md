# Session notes: building Stockvish Salamence

State at 04:40 UTC, December 24, 2026. **The final match is still being played**, so its scores below are partial.
The code is not on `main`: it is in `salamence/` on `claude/determined-brown-qly6k4`. The files named here are on that branch.

## Goal
Build a third engine for Champions VGC 2026 Reg M-D, beside Dragonite and Tyranitar, that beats Dragonite v1.5 and v1.6 and Tyranitar
v1.2 and v1.3 in real Showdown: closed sheets, 2 s a move, 8 s of preview, same hardware.

The brief's target for each opponent is at least 65%, with the lower end of the 95% interval above 60%, over at least 2,000 paired
games on teams never trained or tuned on. Two scores each: *unprepared* (nothing fitted to that opponent; this one decides) and
*prepared*. If the target is out of reach, say so with numbers; don't change it.

## Where it stands
Training is over and the build is frozen: `salamence/nets/salamence.bin`, sha256 `718ef566…`, first pushed in commit `aa261111`.

Unprepared games so far, on the 79 locked teams (`salamence/teams/final.txt`):

| Opponent | Games | Score | 95% interval |
|---|---|---|---|
| Dragonite v1.5 | 200 | 63.0% | 56.8-69.2 |
| Dragonite v1.6 | 100 | 69.0% | 60.2-77.8 |
| Tyranitar v1.2 | 100 | 60.0% | 52.6-67.4 |
| Tyranitar v1.3 | 100 | 60.0% | 51.6-68.4 |

Ahead of all four, but no score meets the target yet: 65% is open against Dragonite and doubtful against Tyranitar. Salamence has had
no fallbacks; its slowest move took 2.33 s.

## What was built (all in `salamence/`)
- **Features** (`src/facts.rs`, `src/enc.rs`): damage, knock-out chances and move order worked out before the network sees them.
- **Network** (`src/net.rs`, `src/big.rs`): attention over ten tokens, 248,481 parameters, one pass for the win chance and both
  sides' policies. Handwritten inference using the processor's matrix tiles (AMX), about 14 µs a position in batches.
- **Search** (`src/search.rs`): a growing tree of simultaneous-move matrix games solved by regret matching, over several guesses of
  the opponent's hidden sets and back Pokémon.
- **Team preview** (`src/preview.rs`): solves the 90 x 90 game on the network, then searches the likeliest pairs.
- **Opponent model** (in `src/search.rs`; off by default): can lean on a network fitted to one opponent's choices.
- **Engine program** (`src/main.rs`): speaks the existing harness's protocol.
- **Training** (`train/`, `src/bin/`): a first network from human games, then nine rounds of self-play.
- **Measuring** (`match/`, `panel/`, `src/bin/`): paired Showdown matches against all four opponents, simulator matches, checks of
  Rust against PyTorch, and what the search gives away against a long one.
- **Documents**: `README.md`, `docs/LOG.md` (every trial with its number and interval), `docs/HANDOFF.md` (for the integrator).

The simulator, the harness and the tournament data are the repository's own. No other agent's files were edited.

## Key decisions, and why
- **No GPU and no spending.** Nobody approved any, so everything ran on 4 CPU cores. The brief's fallback for that is 200,000
  parameters or fewer; the network is about 24% over.
- **The 64-wide network over the 128-wide one.** At equal time it scored 53.8% ± 5.2 against it, and it is about twice as fast.
- **Win-chance target from later searches of the same game, then the result,** instead of half search and half result.
- **Dragonite and Tyranitar were kept out of self-play,** so the unprepared score stays honest. They were used as yardsticks: round 8
  was picked over round 9 on simulator games against Dragonite v1.5 and Tyranitar v1.2, on development teams.
- **Self-play stopped after round 9:** rounds 7, 8 and 9 each showed no gain in play, which is the brief's stopping rule.
- **Always play the likeliest choice.** Best against engines (54.2% ± 4.3 over drawing from the mix), but easier to learn.
- **A shorter final match, fixed before it started:** 600 unprepared and 300 prepared games per opponent. At about 4 games a minute,
  2,000 for all eight would take about 67 hours.

## What didn't work
- **More time.** 2 s against 0.5 s: 50.9% ± 4.2 (340 games). The brief wanted this shown before self-play was scaled up; it was
  measured only afterwards, and it failed. The evaluation is the limit, not the search.
- **Bigger or averaged networks.** 128 wide with more data: 47.7% ± 4.9. Two averaged: 48.2% ± 4.2. Averaging up to four rounds
  barely moved the held-out loss (0.3703 at best, against 0.3709). A 256-wide one was five times slower and no better.
- **Lower held-out loss didn't mean stronger play.** Round 9 had the best losses and scored 47.4% ± 3.6 against round 8.
- **General opponent types** (person, engine, best play). A 62.7% run didn't repeat: 56.6% ± 3.7, against 57.8% ± 3.8 without.
- **Expecting inexact previews from the opponent:** 49.2% ± 3.9.
- **A cache bug** gave wrong features after a Mega Evolution. Fixed, but rounds 1-3 were played with it.
- **16-bit training** first kept the loss itself in 16 bits, which spoiled the policy loss. Sums and losses are now 32-bit.

Worth keeping in mind: knowing the opponent's real move was worth 79.0% ± 5.1 in a ceiling test. Prediction is the largest gain seen.

## Open issues
- The final match is unfinished, and even complete it has fewer games than the brief asks for (about ±4 points unprepared, ±6 prepared).
- The prepared models were fitted to Dragonite v1.5 and Tyranitar v1.2 only; the match will use them against v1.6 and v1.3 as well. In
  the simulator the gains were small: Dragonite 62.0 to 64.6%, Tyranitar 51.8 to 55.4%, both inside the noise.
- The stage 2 gate (log loss 1.342 on held-out ladder decisions) wasn't shown to be met. The human-game network got 1.425 on another
  sample of games, where Dragonite v1.5's human model got 1.640.
- It has no version number yet: by the owner's rule a version gets one only after passing its tests, so until then it is a candidate.
- Without AMX the network is several times slower. Strength on such a machine hasn't been tested.
- Previews take up to about 8.5 s at `pv=8000`. Use `pv=7400` if 8 s is a hard limit.
- Self-play data, training checkpoints and the opponents' builds exist only on the session's temporary machine. The final network, the
  two fitted networks and the match results are on the branch.

## Next steps
1. Let the match finish: unprepared about 13:00 UTC, prepared about 18:00 UTC on December 24. Results go to `salamence/match/results/`.
2. Put the final scores in the README, `docs/LOG.md` and `docs/HANDOFF.md`, and say plainly whether each one meets the target.
3. If Tyranitar stays near 60%, the owner chooses: pay for a GPU and a larger network (gain unproven), rely on the prepared version
   against known engines, or accept the result. The target itself stays as it is.
4. A separate match against Dragonite v1.7 is being set up under `versus/` by another session, with this frozen build.
5. The integrator reviews and merges the branch. Ladder play only by the integrator, after the owner approves.
