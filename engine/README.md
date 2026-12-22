# Stockvish Dragonite

A Pokémon Doubles VGC engine, in the spirit of Stockfish: a fast battle simulator in Rust, a simultaneous-move
search on top of it, and tools to build teams for the current regulation.

Target: **[Gen 9 Champions] VGC 2026 Reg M-D**. See `docs/ARCHITECTURE.md`. The model that plays is
**Stockvish Dragonite v1.x** (`docs/ENGINE.md`, "Names").

## Data

```bash
node tools/extract_dex.js gen9championsvgc2026regmd data   # needs SHOWDOWN_DIR: a built smogon/pokemon-showdown checkout
python3 tools/usage.py CHAOS.json data/usage_chaos.json    # Smogon stats, e.g. 2026-11/chaos/gen9championsvgc2026regmc-1500.json
python3 tools/blend_real.py --ladder teams/ladder/regmd-bo3.txt.gz   # + tournament and ladder teams -> data/usage.json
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

- **Teams to play:** `docs/TEAMS.md` (pastes in `teams/recommended.txt`, game plans in `docs/plans/`: `team-s.md` for team S, the ladder pick).
- **Playing with it:** `docs/PLAYING.md` (Champions on the Switch or Showdown in a browser, with `advise.py`).
- **How it works and how strong it is:** `docs/ENGINE.md` (method, protocol, measurements, results log).
- **Where it's going:** `docs/DESIGN.md` (design direction, the choices behind it and why, plans); `docs/STATUS.md` (where it stands).
