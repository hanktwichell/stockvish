//! `bench NET TEAMS`: microseconds for the features, the network and one simulated turn, over positions of random games.
use metagross::feat::Feat;
use metagross::net::Net;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::Ctx;
use vgc::state::*;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let net = Net::load(&a[1]).unwrap();
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[2]).unwrap()).unwrap();
    let mut r = Xoshiro::new(5);
    let mut pos = vec![];
    while pos.len() < 3000 {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let mut b = Battle::new([&teams[x].1, &teams[y].1]);
        let picks = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
        b.team_preview(&mut Ctx::new(&mut r), picks);
        let mut k = 0;
        while !b.ended && k < 30 { k += 1;
            pos.push(b);
            let ch = [0, 1].map(|s| { let l = b.legal_choices(s, true); l[r.random(l.len() as u32) as usize] });
            b.choose(&mut Ctx::new(&mut r), ch);
        }
    }
    let t = std::time::Instant::now();
    let fs: Vec<Feat> = pos.iter().map(|b| Feat::new(b, 0, true)).collect();
    let tf = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    let _f2: Vec<Feat> = pos.iter().map(|b| Feat::new(b, 0, false)).collect();
    let tf2 = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    let mut s = 0.0;
    for f in &fs { s += net.eval(f, true).value }
    let tn = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    for f in &fs { s += net.eval(f, false).value }
    let tv = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    let mut n = 0;
    for b in &pos { let l = [b.legal_choices(0, true), b.legal_choices(1, true)]; n += l[0].len(); let mut c = *b; let ch = [l[0][0], l[1][0]]; c.choose(&mut Ctx::new(&mut r), ch); }
    let ts = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    println!("{} positions: features {tf:.1} µs (without options {tf2:.1}), network {tn:.1} µs (value only {tv:.1}), legal+turn {ts:.1} µs  [{s:.1} {n}]", pos.len());
}
