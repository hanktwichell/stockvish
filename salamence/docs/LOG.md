# Log of everything tried

Every trial with its number and its 95% interval, failures included. "Pairs" are two games with the teams swapped.
Hardware throughout: 4 Xeon vCPUs at 2.1 GHz, no GPU. "In the simulator": `arena`, both sides' sets open; "in Showdown": `match/`, closed sheets.

## Stage 0: baselines
- Held-out teams: 179 tournament sixes from Dec 21-22 that are in none of the repository's team files (`tools/heldout.py`). 100 to develop on, 79 locked for the final match.
- Reference match, Dragonite v1.5 against Tyranitar v1.2, their release settings, in Showdown (`match/ref.sh`): see the results table in the README.

## The pieces
- Damage estimates (`facts.rs`) against the simulator's own damage, 295,392 hits from random play on 9,552 teams: mean error 1.5% of HP; 1.5% of hits off by more than 8%, and most of those are immunities by ability (Flash Fire, Lightning Rod) that the check itself leaves out.
- Inference (`net.rs`) against PyTorch on 573 positions: win-chance logits within 0.003, policies within 0.003.
- Speed, one core: facts 2.5 µs, win chance 14 µs, both policies 59 µs, a simulated turn 13 µs.

## Stage 0, the reference match
- Dragonite v1.5 against Tyranitar v1.2, 49 pairs (98 games) in Showdown at 2 s a move, development teams: 37.8% [29.4, 46.1] for Dragonite, as on record (121-79 for Tyranitar, 39.5%). No fallbacks; slowest move 2.47 s, slowest preview 8.36 s.

## Stage 2: the network from human games (`h0`)
- 215k parameters, trained on 491,275 positions of open-sheet Reg M-A and M-B games (VGC-Bench logs), 6,000 steps of 1,024.
- On what people chose in 2,176 Reg M-D Bo3 games it never saw (49,203 choices; no Reg M-D game was trained on): log loss **1.425**, first guess right **47.0%**. Dragonite v1.5's human model on the same choices: 1.640, 38.1%. (Its v1.6 successor reports 1.442 / 45.9% on another sample of such games, some of the kind it was trained on.)
- Win chance: it overfits the results of 70,000 games after step 2,000 (log loss on the Reg M-D games 0.513 at 2,000, 0.556 at 6,000), so self-play started from the step-2,000 weights.
- The bare policy, drawn at its own odds, beats Dragonite's human-like player 63.2% ± 4.1 (step 1,000, 400 games).

## Stage 1: ceilings (in the simulator, open sheets, both games of a pair from the same random fours; network r1)
| Test | Score |
|---|---|
| 46 ms a turn against a one-turn look (4 ms) | 58.8% ± 4.2 (400 games) |
| 4 chance samples a cell against 1, one-turn look | 54.8% ± 3.9 (400) |
| 8 bare-policy playouts a leaf (547 ms) against the network (5 ms), one-turn look | 51.0% ± 6.1 (200) |
| **told the opponent's real move** against not, one-turn look | **79.0% ± 5.1** (200) |
| 160 ms against 40 ms | 49.0% ± 4.6 (300) |
| tree against only more samples, 40 ms | 52.8% ± 4.6 (400) |
| tree against only more samples, 160 ms | 54.3% ± 4.7 (300) |
| the likeliest action against drawing from the mix | 54.2% ± 4.3 (400) |
| 4 inner choices against 6 | 53.0% ± 4.1 (400) |
| 2 samples a cell to start against 1 | 50.2% ± 4.3 (400) |

Reading: past ~40 ms the search has got what this evaluation can give. A better evaluation or better prediction is where the wins are.

## Stage 4: self-play rounds
- r1 (20,000 games at 31.9 a second): 55.0% ± 4.7 over r0, 83.7% ± 3.9 over the human-like player, 52.7% ± 4.8 over Dragonite v1.5 at about equal time a turn (172 / 130 ms).
- r2 (30,000 games): 48.7% ± 4.8 over r1, 81.7% ± 4.0 over the human-like player, 59.0% ± 4.5 over Dragonite v1.5 (136 / 131 ms).
- r1 against Tyranitar v1.2 in the simulator (`panel/`), 120 ms: 45.0% ± 7.7 (80 games, the machine busy with self-play).

## A bug found at round 3
- The cache of what a set contributes was keyed without "may still mega evolve" and weight, so a team's other Pokémon kept a stale vector after a mega evolution, and weights above 397 kg were clipped in training but not in play. Win-chance logits were off by 0.073 on average and up to 1.3 against PyTorch; now 0.013 and 0.07 (what rounding to a 64th leaves). Rounds 1-3 were played with it.

## Opponent types (person / engine that expects people / best play), first try
- r1 at 60 ms against Dragonite v1.5: 53.0% ± 5.5 with the types, 54.5% ± 5.6 without. Nothing gained.
