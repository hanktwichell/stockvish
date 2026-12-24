//! `arena A B PAIRS THREADS SEED TEAMS`: `ditto::arena` with this crate's and the engine library's players.
fn main() { ditto::arena::run(&|s, seed| ditto::player::from_spec(s, seed)) }
