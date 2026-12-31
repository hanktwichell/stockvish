//! Stockvish Metagross: a VGC doubles engine written from scratch on the shared simulator (`engine/`, the `vgc` crate).
pub mod belief;
pub mod feat;
pub mod habit;
pub mod judge;
pub mod net;
/// The same network at twice the width (see `net::D`).
#[path = "net.rs"]
pub mod wide;
/// The network told what each Pokémon can do to each (`train/pairs.py`).
pub mod pairs;
pub mod rec;
pub mod search;
pub mod setmem;
pub mod starts;
pub mod tile;
pub mod picks;
pub mod preview;
pub mod player;
