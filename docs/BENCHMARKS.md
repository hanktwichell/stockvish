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

  Both point at the one-turn horizon. Next: a short second-turn lookahead for the top candidates.
- Setup and support moves (Calm Mind, Coil, Psych Up, Helping Hand, Follow Me) are underrated. That fits a one-turn horizon: their payoff comes later.
