//! `label NET IN OUT SHARE`: self-play records with a network's own judgement mixed in: SHARE of the win chance and of the policy come from
//! the network, the rest stay the search's. A larger network teaches a smaller one that way.
use singles::{feat::*, net::*};
use std::io::Write;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = Net::read(&a[1]).unwrap(); let mut b = std::fs::read(&a[2]).unwrap(); let part: f32 = a[4].parse().unwrap(); let z = std::mem::size_of::<Feat>(); let rec = z + 26 * 6 + 8; assert_eq!(b.len() % rec, 0);
    for r in b.chunks_exact_mut(rec) {
        let f: Feat = unsafe { std::ptr::read_unaligned(r.as_ptr() as *const Feat) }; let l = n.look(&f); let get = |r: &[u8], at: usize| f32::from_le_bytes(r[at..at + 4].try_into().unwrap());
        for s in 0..2 {
            let k: Vec<u16> = (0..13).map(|i| u16::from_le_bytes([r[z + 2 * (13 * s + i)], r[z + 2 * (13 * s + i) + 1]])).collect(); let at = |i: usize| z + 52 + 4 * (13 * s + i);
            let old: f32 = (0..13).map(|i| get(r, at(i))).sum(); if old <= 0.0 { continue }
            let q: Vec<f32> = k.iter().map(|&c| if c == 65535 { f32::MIN } else { n.score(&l, s, c) }).collect(); let top = q.iter().cloned().fold(f32::MIN, f32::max); let e: Vec<f32> = q.iter().zip(&k).map(|(x, &c)| if c == 65535 { 0.0 } else { (x - top).exp() }).collect(); let t: f32 = e.iter().sum();
            for i in 0..13 { let v = (1.0 - part) * get(r, at(i)) / old + part * e[i] / t; r[at(i)..at(i) + 4].copy_from_slice(&v.to_le_bytes()) }
        }
        let v = (1.0 - part) * get(r, rec - 8) + part * l.value; r[rec - 8..rec - 4].copy_from_slice(&v.to_le_bytes());
    }
    std::fs::File::create(&a[3]).unwrap().write_all(&b).unwrap();
}
