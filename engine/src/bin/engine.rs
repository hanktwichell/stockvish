//! Stockvish Dragonite: the command loop of `src/serve.rs` under its name.

/// The model that plays, Stockvish Dragonite v1.x, as the ladder counts its versions (the crate's own version stays put: other
/// builds lock it).
const VERSION: &str = "1.10-candidate";

fn main() {
    vgc::serve::serve(&format!("Stockvish Dragonite v{VERSION}"));
}
