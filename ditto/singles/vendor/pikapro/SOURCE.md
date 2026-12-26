# Where this comes from

`pikapro` 0.3.0 from crates.io, made from https://github.com/spedr/pikapro-engine at commit `eacb6751f8cf4152b9c514e62d3d9cf97112d72b`, folder `crates/pikapro`. MIT: `LICENSE`, and `THIRD_PARTY_NOTICES` for what it holds of others' work. Both are unchanged.

What Stockvish changed (each addition says "Stockvish" in the code):

- `src/battle.rs`: added `set_up`, `set_up_mid`, `rest`, `settle`, `pokemon` and `last_move`, to start a battle from a position met elsewhere.
- `src/resolve/mod.rs`: added `queue_rest` and `settle`, which those use; the module `queue` is open to the rest of the crate.
- `Cargo.toml`: only what is needed to build it here. `tests/`, `testdata/`, `Cargo.lock` and `Cargo.toml.orig` are left out.

To see the difference: unpack https://static.crates.io/crates/pikapro/pikapro-0.3.0.crate and compare the folders.
