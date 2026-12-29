# Team preview: weighing searches and sharing what they find (Dec 29)

**Question:** does `share=1` (`src/preview.rs`, `Share`) win more games than the present preview? Off by default.

**Measured first** (`bin/pvdata`, 16,000 plan pairs of 160 pairings of training teams, n122; `fit.py`). Points of win chance, root mean square
against a 600-step search:

| | error |
|---|---|
| network's first guess | 9.75 |
| one 24-step search | 5.54 |
| the two averaged, as the preview does now (`pblend=1`) | 6.42 |
| best fixed weight for the guess (0.1 to 0.2) | 5.42 |

A 600-step search is itself no truth, and shares its network with the others. Correcting also the pairs that share leads or fours with searched
ones (Gaussian process fitted on half the pairings, scored on the other half; 60 random pairs searched): searched pairs 6.56 now, 5.52 corrected; pairs
never searched 9.56, 8.58 corrected. Cost: none seen (355 searches in 8 s with and without).

**Match 1**, simulator, open sets, previews played (2 s), 100 steps a move, likeliest move, development teams: `share=1` against the present
preview, same network, 4,000 games (`run.sh`, seeds 501 to 504). **Rule, written before any result:**
- *Dropped* if the upper end is under 51%.
- *Go on* if the whole 95% range is above 50%: Showdown at full time, both against Salamence, 300 pairs an arm.
- *Otherwise*: 4,000 more games (seeds 505 to 508), then on both together: go on only if the range is above 50%.

**First 4,000 games (18:15 UTC): 50.3% ± 1.4** (50.0, 50.6, 50.0, 50.6 by seed). By the rule, 4,000 more: `run.sh 505`.

**Second 4,000 (19:43 UTC): 50.6% ± 1.4** (50.3, 50.9, 51.3, 49.7). **All 8,000: 50.4% ± 1.0. Not shown, so by the rule it goes no further:** `share` stays
in the code, off. If it gains anything, it is under 1.5 points at this setting. Better estimates of the plans did not make a visibly better choice of plan.
