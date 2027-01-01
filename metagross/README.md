# Stockvish Metagross

A fourth engine for Pokémon Champions VGC doubles (Reg M-D), written from scratch. It shares only the simulator (`engine/`, the `vgc`
crate, with its position reader) and the match tools (`engine/harness`, Showdown); its network, search, team preview and training are its own.
Nothing here is copied from Dragonite, Tyranitar or Salamence, and no network of theirs is used. `match/match.js`, `match/score.py` and
`match/compare.py` are Salamence's match scripts (match tools), with a ceiling-test hook added.

**Status: a candidate, not a version.** It gets a number when it passes its final test (`docs/LOG.md`).

- `src/feat.rs`: what the network sees. `src/net.rs`: the network by hand; `train/model.py`: the same in PyTorch; `train/check.py` holds one against the other.
- `src/search.rs`: the search. `src/preview.rs`: team preview. `src/main.rs`: the engine behind the command protocol of `engine/docs/ARCHITECTURE.md`.
- `src/bin/gen.rs`: self-play. `train/train.py`, `train/loop.sh`: training rounds. `src/bin/arena.rs`: matches in the simulator.
- `match/mg.sh`: matches in real Showdown against the release versions of the other three engines, at their release settings.
- `docs/LOG.md`: every experiment, failures included.

Build with the machine's own instructions: `RUSTFLAGS="-C target-cpu=native" cargo build --release`.
