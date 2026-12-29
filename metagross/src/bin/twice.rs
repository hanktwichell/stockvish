//! How much of a search's value is noise: `twice NET TEAMS GAMES STEPS SEED`. At every position of self-play games, the network's
//! value and two searches of STEPS steps with different dice; prints the rms distances between them.
use metagross::{player::judge, preview, search::*};
use std::time::Duration;
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::Ctx;
use vgc::state::*;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 6 { eprintln!("twice NET TEAMS GAMES STEPS SEED"); std::process::exit(2); }
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[2]).unwrap()).unwrap();
    let mut j = judge(&a[1]);
    let mut p = Params::default(); p.steps = a[4].parse().unwrap(); p.time = Duration::from_secs(60);
    let mut r = Xoshiro::new(a[5].parse().unwrap());
    let (mut n, mut e) = (0.0, [0f64; 3]);
    for _ in 0..a[3].parse::<usize>().unwrap() {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let b0 = Battle::new([&teams[x].1, &teams[y].1]);
        let f = preview::preview(j.as_mut(), &[(1.0, b0)], 0, Duration::ZERO, &p, 0, r.next_u64());
        let picks = [preview::take(&f.mix, 0.0, &mut r), preview::take(&f.theirs, 0.0, &mut r)];
        let mut b = preview::start(&b0, picks, r.next_u64());
        let mut turns = 0;
        while !b.ended && turns < 100 {
            turns += 1;
            let g = j.values(&[b])[0];
            let f = Search::new(j.as_mut(), p.clone(), r.next_u64()).run(&[(1.0, b)], 0, None);
            let h = Search::new(j.as_mut(), p.clone(), r.next_u64()).run(&[(1.0, b)], 0, None);
            let (v, w) = (f.value, h.value);
            n += 1.0;
            for (s, d) in e.iter_mut().zip([v - w, g - v, g - (v + w) / 2.0]) { *s += (d as f64).powi(2) }
            let ch = [take(&f.mix, 0.0, &mut r), take(&f.theirs[0], 0.0, &mut r)];
            b.choose(&mut Ctx::new(&mut r), ch);
        }
    }
    println!("{n} positions, {} steps: search against search {:.4}, network against search {:.4}, against the mean of both {:.4}", a[4], (e[0] / n).sqrt(), (e[1] / n).sqrt(), (e[2] / n).sqrt());
}
