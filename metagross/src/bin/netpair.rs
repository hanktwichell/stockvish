//! `netpair A B TEAMS [N]`: two networks of any width on N positions of random games: largest and mean difference of the win chance and of the first guesses, and
//! what each costs, features included, in batches of 25, of 7 and one at a time (µs a position). `MG_NOTILES=1`: as on a machine without matrix tiles.
use metagross::player::judge;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::Ctx;
use vgc::state::*;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[3]).unwrap()).unwrap();
    let n: usize = a.get(4).map_or(4000, |x| x.parse().unwrap());
    let mut r = Xoshiro::new(9);
    let mut pos = vec![];
    while pos.len() < n {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let mut b = Battle::new([&teams[x].1, &teams[y].1]);
        let p = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
        b.team_preview(&mut Ctx::new(&mut r), p);
        for _ in 0..100 { if b.ended { break; } pos.push(b); let l = [0, 1].map(|s| b.legal_choices(s, true)); let c = [0, 1].map(|s| l[s][r.random(l[s].len() as u32) as usize]); b.choose(&mut Ctx::new(&mut r), c); }
    }
    let mut j = [judge(&a[1]), judge(&a[2])];
    let (mut mv, mut sv, mut mp) = (0f32, 0f32, 0f32);
    for b in &pos { let (x, y) = (j[0].see(b, true), j[1].see(b, true)); let d = (x.value - y.value).abs(); mv = mv.max(d); sv += d; for s in 0..2 { for (p, q) in x.prior[s].iter().zip(&y.prior[s]) { mp = mp.max((p - q).abs()) } } }
    let (x, y) = (j[0].values(&pos), j[1].values(&pos));
    let mb = x.iter().zip(&y).map(|(a, b)| (a - b).abs()).fold(0.0, f32::max);
    println!("{} positions: win chance differs by at most {mv:.5} (in batches {mb:.5}), on average {:.5}; first guesses by at most {mp:.5}", pos.len(), sv / pos.len() as f32);
    for (k, j) in j.iter_mut().enumerate() { for z in [25, 7, 1] { let mut best = f64::MAX; for _ in 0..3 { let t = std::time::Instant::now(); for c in pos.chunks(z) { std::hint::black_box(j.values(c)); } best = best.min(t.elapsed().as_secs_f64()) } print!("{} batches of {z}: {:.1} µs   ", a[1 + k], best * 1e6 / pos.len() as f64) } println!() }
}
