//! Stockvish Ditto: a player for Showdown's Random Doubles (`gen9championsrandomdoublesbattle`): dealt teams, six a side,
//! levels, no team preview, the foes unknown until they come out. The simulator and the reading of a battle are `engine/`'s;
//! the networks, the search and the training are here (v1.0 used the library's search, with the settings below).
use std::path::{Path, PathBuf};

pub mod arena;
pub mod big;
pub mod enc;
pub mod facts;
pub mod net;
pub mod player;
pub mod rec;
pub mod search;
pub mod table;

/// The model's name, the one place it is written. Its versions are counted apart from the other models'.
pub const NAME: &str = "Stockvish Ditto";
/// The version that plays, with "-candidate" until it has passed its tests (docs/WORKING_TOGETHER.md). Not the crate's version.
pub const VERSION: &str = "1.2-candidate";

/// v1.0's settings, for `DITTO_NET=`, as the variables the engine's library reads. One set from outside wins, so a test can change one at a time;
/// set to nothing it is off. A value ending in `.json` is a file in `data/`.
pub const SETTINGS: &[(&str, &str)] = &[
    ("VGC_EVAL_WEIGHTS", "value.json"), // who is winning
    ("VGC_HUMAN", "human.json"),        // what people do
    ("VGC_REPLY", "reply.json"),        // the second look at the other side's reply
    ("VGC_MOVE_RACE", "4/0.5/1"),       // the best few choices raced over the same games, four further turns
    ("VGC_TREE_END", "5"),              // with five or fewer Pokémon left: the tree to the battle's end
    ("VGC_AGAIN", "1"),                 // a second Protect in a row can be expected from them
    ("VGC_STYLE", "greedy"),
];

/// `data/` beside the crate this program was built in, or beside its first folder up that has one (a build moved elsewhere).
pub fn data_dir() -> PathBuf {
    let exe = std::env::current_exe().unwrap_or_default();
    let near = exe.ancestors().map(|d| d.join("data")).find(|d| d.join("human.json").is_file() && d.join("reply.json").is_file());
    near.unwrap_or_else(|| Path::new(env!("CARGO_MANIFEST_DIR")).join("data"))
}

/// Puts Ditto's settings in place. Call it before anything of the library runs.
pub fn settings() {
    let dir = data_dir();
    for (k, v) in SETTINGS {
        match std::env::var(k) {
            Ok(x) if x.is_empty() => std::env::remove_var(k),
            Ok(_) => {}
            Err(_) if v.ends_with(".json") => std::env::set_var(k, dir.join(v)),
            Err(_) => std::env::set_var(k, v),
        }
    }
}
