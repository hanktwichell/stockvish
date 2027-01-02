//! Stockvish Ditto for Showdown's [Gen 9] Random Battle.
use pikapro::*;
use pikapro_teams::random_battle as rb;

pub fn mix(mut z: u64) -> u64 { z = z.wrapping_add(0x9E3779B97F4A7C15); z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9); z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB); z ^ (z >> 31) }
/// A team as Showdown deals it. (Its generator can fail on a seed, as Showdown's does; then the next seed.)
pub fn deal(seed: u64) -> Vec<rb::RandomSet> {
    for j in 0.. {
        let n = mix(seed.wrapping_mul(1_000_003).wrapping_add(j));
        if let Ok(s) = rb::generate(rb::RandomBattle::Singles, &mut BattleRng::new(Seed::ShowdownGen5([(n >> 48) as u16, (n >> 32) as u16, (n >> 16) as u16, n as u16]))) { return s; }
    }
    unreachable!()
}
/// A battle between two dealt teams, without a log.
pub fn battle(a: u64, b: u64, seed: u64) -> Battle {
    Battle::new(Format::gen9_random_battle(), [a, b].map(|s| rb::to_team(&deal(s))), BattleOptions::new(Seed::fast(seed)).without_events()).unwrap()
}
pub mod big; pub mod eval;
pub mod feat;
pub mod folk; pub mod folk_net;
pub mod game;
pub mod guess;
pub mod net;
pub mod pair;
pub mod played; pub mod player;
pub mod replay;
pub mod roll;
pub mod search;
pub mod veil;
pub mod world;
