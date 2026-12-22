# What it's worth: held-out tests (Dec 22)

Tyranitar tunes with its own simulator and pilots, so it isn't the judge. The first engine's `teameval` is: another
simulator, checked against Showdown, with another player. The main judge is its `human` player, which draws moves from a model of
real ladder games: 6,000 games a team, the same opponents and seeds for every version of a team. Errors are standard
errors over teams. Repeat it all with `tools/holdout.sh`.

- **A, walk-forward.** 20 teams from the Las Vegas Regional (Dec 6, Reg M-C), tuned for the metagame expected on
  Dec 5 and judged against 29 other teams that were there. No Las Vegas team is in the pool, and the spread priors were
  rebuilt without them. (The pool's full sets are December ladder teams, reweighted to the usage expected on Dec 5.)
- **B, current.** 18 online Reg M-D teams tuned for the metagame of Dec 20, against 35 others, held out the same way.
  Most of these pastes leave one or two spreads out; those were filled with typical ones first, on both sides.

Change in score against the teams' own spreads, 60 s of tuning a team:

| Spreads | A: Las Vegas (20) | B: Reg M-D (18) | Both (38) |
|---|---|---|---|
| **Tyranitar** | **+0.9% ± 0.4** (14 up, 4 down) | **+1.6% ± 0.4** (15 up, 1 down) | **+1.2% ± 0.3** |
| Tyranitar, every proposal, confirmed or not | +0.8% ± 0.4 | +2.0% ± 0.4 | +1.4% ± 0.3 |
| `spreadopt`, the first engine's best 1v1 race | -0.5% ± 0.5 | +1.2% ± 0.5 | |
| each Pokémon's commonest spread | -0.7% ± 0.5 | -0.5% ± 0.5 | |

Head to head over all 38, Tyranitar beats `spreadopt` by 0.9% ± 0.3 and the commonest spreads by 1.8% ± 0.4. On B alone
the lead over `spreadopt` (0.4% ± 0.4) is within the noise.

**A second judge.** The first engine's `quick` player, 400 games a team, gives Tyranitar's spreads +1.4% ± 1.0 on A,
+3.5% ± 1.5 on B and +2.4% ± 0.9 over both (22 up, 12 down). It is noisier but agrees that they gain. The other spreads
were not run with it, and the search players were too slow for a useful sample.

## Does following the metagame help? Not shown, in two tests

**C.** B's 18 teams tuned instead for the metagame of Dec 3, before Reg M-D brought Heatran, Regidrago, Regieleki and
others, and judged against the same 35 Reg M-D teams: +1.6% ± 0.4, the same as tuning for the right one (difference
0.0% ± 0.4).

**The larger test**, planned in writing before it ran ([plan and full result](METATEST.md)): 120 ladder teams tuned for the current
metagame and for the one of Dec 3, this time with only the old Pokémon and the old spread statistics.

| Current minus old | |
|---|---|
| against 53 Reg M-D teams (the measure that counts) | +0.24% ± 0.14, 95% interval -0.04% to +0.52%: not significant |
| against 49 Las Vegas teams (Reg M-C) | +0.26% ± 0.14 |
| the first less the second: fit to the metagame itself | -0.02% ± 0.12 |

The spreads tuned for today do no better against today's teams than against last regulation's, relative to the old ones. The gain
from tuning (+1.4% ± 0.2 here, over typical ladder spreads) comes from what works for the team in general.

What is shown: the metagame model predicts the next tournament much better than the alternatives (excess log loss
1.44, against 1.87 for the last event alone and 2.26 for all past events alike; 38 events predicted). What isn't:
that this turns into better spreads.

## Limits

- A gain of about 1% is one more win in a hundred games. Single changes carry errors near 1%, and some teams got worse
  (the Las Vegas winner's lost 3.0%).
- Confirming a change before making it did not raise the score here (first two rows). It keeps the number of changes down.
- Twelve other Las Vegas teams were used while Tyranitar was being made; they appear here only as opponents.
- `teambuilder/scripts/spread-search.mjs`, the team builder's own simulated spread search, was not compared.

## Fidelity

Random-choice games replayed in Showdown with every roll fixed (low, middle, high), 400 games each, games decided by the order
of a Speed tie left out: 97.5-99.0% identical for tournament teams, 92.4-94.2% for ladder teams (random choices
overuse rare moves). HP, status, stages, items, field and who is out are compared after each turn, for up to 12 turns.
