//! `clock NET`: where a line's time goes, in microseconds each: a step of the battle, the features, the damage table, the whole look, the policy.
use pikapro::*;
use singles::{feat::*, net::Net, pair, *};
use std::{hint::black_box, time::Instant};
fn main() {
    let net = Net::read(&std::env::args().nth(1).unwrap()).unwrap(); let mut all = vec![]; let mut r = BattleRng::new(Seed::fast(5));
    for g in 0..60u64 { let mut b = battle(g, g + 1000, g); while !b.is_over() { all.push(b.fork(Seed::fast(g))); for s in SideId::BOTH { let l = *b.legal_actions(s); if !l.is_waiting() { b.submit(s, l.sample(&mut r)).unwrap(); } } } }
    let n = all.len() as f64; let fs: Vec<Feat> = all.iter().map(feat).collect(); let us = |t: Instant| t.elapsed().as_secs_f64() * 1e6 / n / 10.0; println!("{n} positions");
    let t = Instant::now(); for _ in 0..10 { for b in &all { let mut b = b.fork(Seed::fast(1)); for s in SideId::BOTH { let l = *b.legal_actions(s); if !l.is_waiting() { b.submit(s, l.sample(&mut r)).unwrap(); } } black_box(&b); } } println!("step {:.1}", us(t));
    let t = Instant::now(); for _ in 0..10 { for b in &all { black_box(feat(b)); } } println!("features {:.1}", us(t));
    let t = Instant::now(); for _ in 0..10 { for f in &fs { black_box(pair::all(f)); } } println!("damage table {:.1}", us(t));
    let t = Instant::now(); for _ in 0..10 { for f in &fs { black_box(net.look(f)); } } println!("look {:.1}", us(t));
    let mut h = 0u64; for f in &fs { let l = net.look(f); h = mix(h ^ l.value.to_bits() as u64); } println!("print of all values {h:x}"); let ls: Vec<_> = fs.iter().map(|f| net.look(f)).collect(); let t = Instant::now(); for _ in 0..10 { for (b, l) in all.iter().zip(&ls) { for s in SideId::BOTH { let g = *b.legal_actions(s); if !g.is_waiting() { black_box(net.policy(l, b, s, g.slot(0))); } } } } println!("policy {:.1}", us(t));
}
