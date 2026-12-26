//! `pvmat TEAMS OUT PAIRINGS SEED NET[,NET...]`: for random pairings of the teams, each network's win chance of side 0 for all 90 x 90 ways the two sides can bring and lead (open sheets),
//! as little-endian f32, pairing after pairing, network after network. The plans are in the order of `salamence::preview::options`. For `preview_room.py`.
use lab::*;
use salamence::net::*;
use salamence::preview::{options, start};
use std::io::Write;
use vgc::rng::{Rng, Xoshiro};
use vgc::state::*;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let teams = read_teams(&a[1]); let (n, seed): (usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let nets: Vec<Net> = a[5].split(',').map(|p| Net::load(p).unwrap()).collect(); let mut out = std::io::BufWriter::new(std::fs::File::create(&a[2]).unwrap()); let mut r = Xoshiro::new(seed);
    for _ in 0..n {
        let (x, y) = loop { let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize); if x != y && teams[x].1.len() == 6 && teams[y].1.len() == 6 { break (x, y) } };
        let b = Battle::new([&teams[x].1, &teams[y].1]); let o = options(6); let s0 = r.next_u64();
        for net in &nets { let mut st = Store::new(); for i in &o { let row: Vec<Battle> = o.iter().map(|j| start(&b, [*i, *j], s0)).collect(); let row: Vec<&Battle> = row.iter().collect(); for v in net.values(&row, &mut st) { out.write_all(&v.to_le_bytes()).unwrap() } if st.full() { st = Store::new() } } }
    }
}
