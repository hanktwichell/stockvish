# Dragonite 2: a dropped candidate, not the engine
**Stockvish Dragonite, the engine that plays, is in `engine/`.** This is Dragonite's program with another way of choosing moves. It came out level with v1.8 (engine/docs/ENGINE.md, Dec 25), so it never got a number
and nothing uses it; it is kept for its tests.

- **From Dragonite 1** (`engine/`, used as a library): the command protocol, the reading of a battle and the guesses at hidden sets, the team preview, the model of how
  people play, the memory of an opponent (openings, habits, results of our own plans), the belief about whether an opponent plays like a person, the play styles.
- **New here** (`src/search.rs`): each side's choices come from a policy network, the few likeliest are played against each other, and the tree grows where both sides'
  strategies lead. It is Stockvish Salamence's search (v1.1) and its network, `salamence/nets/salamence.bin`. The change: at the root the opponent is expected to play like a
  person, as Dragonite's model of people sees them, for the share the belief gives; the rest is best play.
- `engine/src/serve.rs` has one hook for it, `MOVER`; without it nothing in Dragonite 1 changes.

Why: with open sheets, Dragonite's preview and Salamence's moves beat v1.8 247-153, while Salamence's preview with Dragonite's moves was level (`engine/docs/ENGINE.md`, Dec 25).

Build: `cargo build --release` here with `RUSTFLAGS="-C target-cpu=native"`. Play: v1.8's spec with `path=dragonite/target/release/dragonite` (`rp=`, `mr=`, `te=` and `ag=` have no effect on its moves).
For tests: `DRAGONITE_NET=FILE` another network, `DRAGONITE_SET=key=value:...` the tree's settings (`src/lib.rs`).
