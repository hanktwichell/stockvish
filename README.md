# vgc-engine

A Pokémon Doubles VGC engine, in the spirit of Stockfish: a fast battle simulator in Rust, a simultaneous-move
search on top of it, and tools to build teams for the current regulation.

Target: **[Gen 9 Champions] VGC 2026 Reg M-D**. See `docs/ARCHITECTURE.md`.

## Data

```bash
node tools/extract_dex.js gen9championsvgc2026regmd data   # needs SHOWDOWN_DIR: a built smogon/pokemon-showdown checkout
python3 tools/usage.py CHAOS.json data/usage.json          # Smogon stats, e.g. 2026-11/chaos/gen9championsvgc2026regmc-1500.json
```

## Use it

```bash
cargo build --release
# advice while you play (Switch or browser): type what you see, get the engine's move
python3 tools/advise.py --team my_team.txt --opp "Incineroar, Sneasler, Garchomp, Sinistcha, Kingambit, Rillaboom"
# the engine itself (UCI-like protocol): docs/ENGINE.md
./target/release/engine
# build teams: docs/ENGINE.md, "Team building"
```

`docs/ENGINE.md` explains how the engine decides, how to measure it, and the results so far.
