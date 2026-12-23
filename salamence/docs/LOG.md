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
