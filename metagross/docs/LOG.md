# Metagross: log of everything tried

Every experiment with its number, its 95% interval and a verdict, failures included; then what to do next. Read this first in a new session.
Hardware: 4 Xeon vCPUs at 2.1 GHz with AMX, 16 GB, no GPU. "In the simulator": `bin/arena`, both sides' sets open. "In Showdown": `match/mg.sh`, each side through its own harness.

## Dec 25: setup
- Release engines built with `versus/setup.sh` into `/home/user/w`: Dragonite v1.8 `47d7aeb9`, Tyranitar v1.8 `dd98905`, Salamence v1.1 `58886938b`; Showdown `6b6a5c7b`. `match/mg.sh` holds their release settings (copied from `versus/results/*/run.sh`).
- **Setup proof and reference for the development teams**: Salamence's code (main's `salamence/`, v1.1 plus the sleep fix) against Dragonite v1.8, closed sheets, 2 s a move, 8 s of preview, `teams/dev.txt`, 50 pairs: **60-40, 60.0% [51.6, 68.4]**, no fallbacks, slowest move 2.2 s / 3.0 s, slowest preview 8.2 s / 8.3 s. About 4 games a minute.
- Checked in the code: Salamence's search (`salamence/src/search.rs`, `run`) hands the simulated opponent our true sets in every world; Dragonite's and Tyranitar's do the same through the shared position reader.
- The owner (06:05 UTC): Metagross is to be built from scratch, sharing only the simulator and the match tools. A first copy of Salamence's code and network was deleted unpushed. Nothing of Salamence's is in this folder.

## Dec 25: the design, written from nothing
- `src/feat.rs`: nine tokens (each side's four Pokémon, the field). Damage by move comes from the simulator's own `get_damage` on a scratch copy (middle roll, no critical hit), bench Pokémon placed on the field for the question; bench against bench is left out.
- `src/net.rs` / `train/model.py`: a transformer, 64 wide, 3 layers, 4 heads; value, three side guesses (Pokémon left on each side at the end, final HP margin), and a score per option of each field slot. A joint choice's prior is the product of its slots' options.
- **Rust against PyTorch** (`train/check.py`): 300 positions, 6,451 option scores: largest difference 9e-7 in win chance, 7e-6 in option scores.
- `src/search.rs`: matrix game per position, one played turn per cell, regret matching, growth along the strategies with widening samples of chance; several worlds at the root with one strategy of ours across them.
- Bootstrap without a network (`rules` in `src/judge.rs`: HP and numbers left for the value, damage for the priors), 16 growth steps, random fours, development teams, in the simulator: 97.5% ± 4.9 against random (40 games), 66.0% ± 8.1 against `greedy`, 74.0% ± 8.5 against `sh` (100 games each). The priors alone: 49.0% ± 8.2 against `greedy`.
- Speed: 217 games a second of self-play with the rules, 14 a second with the network searched in full (about 84 µs a judged position, features included), 29 a second with 30% of the decisions searched in full.
- Training teams (`data/train_teams.txt`, not in the repository): the 9,349 Reg M-D ladder teams of `engine/teams/ladder` with the commonest spreads filled in, the real tournament teams of `engine/teams/real`, and the generator's 100. The development teams (`teams/dev.txt`, Salamence's 100 held-out tournament sixes of Dec 21-22) are in none of them.
