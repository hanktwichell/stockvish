//! `who TEAMS FILE.pos SEED POSITIONS`: which two teams each position of `bin/truth.rs` comes from (its first draw), checked against the species in the records. A line: game, team 0, team 1, 1 if the species agree (one a side may differ: a Mega).
//! Games whose start had to be drawn again (rare) show 0.
use lab::*;
use vgc::rng::{Rng, Xoshiro};
use vgc::state::Battle;

fn main() {
    let a: Vec<String> = std::env::args().collect(); let teams = read_teams(&a[1]); let d = std::fs::read(&a[2]).unwrap(); let (seed, n): (u64, usize) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let size = lab::sal::SREC; let order: Vec<usize> = std::fs::read_to_string(a[2].trim_end_matches(".pos")).unwrap().lines().filter_map(|l| l.split(' ').next()?.parse().ok()).collect();
    assert_eq!(d.len(), size * order.len()); assert!(order.len() <= n);
    for (i, g) in order.iter().enumerate() {
        let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(*g as u64)); let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let b = Battle::new([&teams[x].1, &teams[y].1]); let rec = &d[i * size..];
        let ok = (0..2).all(|s| 3 <= (0..4).filter(|&k| { let v = u16::from_le_bytes([rec[(s * 4 + k) * 14], rec[(s * 4 + k) * 14 + 1]]); v == 0 || (0..b.sides[s].n as usize).any(|m| b.sides[s].mons[m].species + 1 == v) }).count());
        println!("{g} {x} {y} {}", ok as u8);
    }
}
