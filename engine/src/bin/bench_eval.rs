//! Times the evaluation on positions from random games: `bench_eval [N]`.
use std::time::Instant;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::search::{eval, features};
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

fn main() {
    let n: usize = std::env::args().nth(1).and_then(|s| s.parse().ok()).unwrap_or(200);
    let teams = parse_team_file(&std::fs::read_to_string("teams/sample/generated.txt").unwrap()).unwrap();
    let mut rng = Xoshiro::new(5);
    let mut pos = vec![];
    while pos.len() < n {
        let a = rng.random(teams.len() as u32) as usize;
        let c = rng.random(teams.len() as u32) as usize;
        let mut b = Battle::new([&teams[a].1, &teams[c].1]);
        let picks = [random_preview(6, &mut rng), random_preview(6, &mut rng)];
        let mut r2 = Xoshiro::new(rng.next_u64());
        let mut cx = Ctx::new(&mut r2);
        b.team_preview(&mut cx, picks);
        while !b.ended && pos.len() < n {
            let c0 = b.legal_choices(0, false);
            let c1 = b.legal_choices(1, false);
            let ch = [c0[rng.random(c0.len() as u32) as usize], c1[rng.random(c1.len() as u32) as usize]];
            b.choose(&mut cx, ch);
            if b.request == RequestKind::Move && !b.ended {
                pos.push(b);
            }
        }
    }
    let reps = 50;
    let t = Instant::now();
    let mut s = 0f32;
    for _ in 0..reps {
        for b in &pos {
            s += features::features(b)[15];
        }
    }
    let f = t.elapsed().as_nanos() as f64 / (reps * pos.len()) as f64;
    let t = Instant::now();
    eval::FORCE_HEURISTIC.with(|x| x.set(true));
    for _ in 0..reps {
        for b in &pos {
            s += eval::evaluate(b);
        }
    }
    let h = t.elapsed().as_nanos() as f64 / (reps * pos.len()) as f64;
    // a turn's simulation, for scale
    let t = Instant::now();
    let mut r3 = Xoshiro::new(1);
    for _ in 0..reps {
        for b in &pos {
            let mut c = *b;
            let c0 = c.legal_choices(0, false)[0];
            let c1 = c.legal_choices(1, false)[0];
            let mut cx = Ctx::new(&mut r3);
            c.choose(&mut cx, [c0, c1]);
        }
    }
    let sim = t.elapsed().as_nanos() as f64 / (reps * pos.len()) as f64;
    println!("features {f:.0} ns, heuristic eval {h:.0} ns, one turn {sim:.0} ns ({s})");
}
