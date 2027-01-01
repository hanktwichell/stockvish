Scripts of the singles lab as they ran, with one machine's paths (`/home/user/cache/sin`; the networks and games in its `sp/`).

- `vs.sh ARENA A B SEED SECONDS CORES`: one comparison of two players on several cores, added up. ARENA is a build of `src/bin/arena.rs`.
- `gen4.sh N`: self-play in N files of 1,500 games (`src/bin/selfplay.rs`); finished files are kept, so it can be started again. `tr4.sh`: a training run after it.
- `cmpp.py PT BIN RECORDS P`: writes BIN from a trained PT and holds the engine's figures (`net_check`) against the trainer's; `check_far.py PT BIN RECORDS N P` over many positions (3,000 are too few: a fault in one of 300 was missed).
- `judge.py`: networks on games none of them learned from, with intervals.
- `sd.sh`, `sd5.sh`, `sdreal.sh`, `sdsum.py`: games on a local Showdown server, and what came of them.
- `../../../tools/same_answers.py`: two doubles builds given the same seed and steps, to show that a change changes nothing.
- `regret1.sh SECONDS SEED OUT`, `regret.py`: what the choices of several settings give away by a long search's figures (`src/bin/regret.rs`).
