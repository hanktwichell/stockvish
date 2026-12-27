//! Times the pieces a search visit pays for on positions from random games on real teams:
//! `bench_search [N] [TEAM_FILE]`.
use std::time::Instant;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{random_preview, HumanPlayer, Player};
use vgc::search::{advance, candidates, eval, reduced_candidates};
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

fn main() {
    let n: usize = std::env::args().nth(1).and_then(|s| s.parse().ok()).unwrap_or(300);
    let file = std::env::args().nth(2).unwrap_or_else(|| "teams/sample/generated.txt".into());
    let teams = parse_team_file(&std::fs::read_to_string(&file).unwrap()).unwrap();
    let mut rng = Xoshiro::new(5);
    let mut pos = vec![];
    while pos.len() < n {
        let a = rng.random(teams.len() as u32) as usize;
        let c = rng.random(teams.len() as u32) as usize;
        let mut b = Battle::new([&teams[a].1, &teams[c].1]);
        let picks = [random_preview(b.sides[0].n as usize, &mut rng), random_preview(b.sides[1].n as usize, &mut rng)];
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
    let time = |name: &str, f: &mut dyn FnMut(&Battle) -> usize| {
        let t = Instant::now();
        let mut s = 0usize;
        for _ in 0..5 {
            for b in &pos {
                s += f(b);
            }
        }
        let us = t.elapsed().as_secs_f64() * 1e6 / (5 * pos.len()) as f64;
        println!("{name:<22} {us:8.2} us  (avg size {:.1})", s as f64 / (5 * pos.len()) as f64);
    };
    time("candidates x2", &mut |b| candidates(b, 0).len() + candidates(b, 1).len());
    time("reduced_candidates x2", &mut |b| reduced_candidates(b, 0).len() + reduced_candidates(b, 1).len());
    time("legal_choices x2", &mut |b| b.legal_choices(0, false).len() + b.legal_choices(1, false).len());
    time("evaluate", &mut |b| (eval::evaluate(b) > 0.5) as usize);
    let mut x = [0f32; vgc::search::vnet::ROW];
    for (name, enc) in [("vnet encode v1", vgc::search::vnet::Enc::V1), ("vnet encode v2", vgc::search::vnet::Enc::V2)] {
        time(name, &mut |b| {
            vgc::search::vnet::encode(b, enc, &mut x);
            (x[0] > 0.5) as usize
        });
    }
    time("linear features", &mut |b| (vgc::search::features::side_pair(b).0[0] > 0.5) as usize);
    if let Some(hm) = vgc::search::human::model() {
        // the sum of each probability times its place says whether two builds agree
        let mut sum = 0f64;
        time("human joint_probs", &mut |b| {
            let c = b.legal_choices(0, false);
            let q = hm.joint_probs(b, 0, &c);
            sum += q.iter().enumerate().map(|(i, x)| *x as f64 * i as f64).sum::<f64>();
            c.len()
        });
        println!("{:<22} {sum:.4}", "  its checksum");
        time("human option_features", &mut |b| {
            (0..2).map(|k| vgc::search::human::option_features(b, Pos::new(0, k), &b.slot_options(0, k, false), hm.dmg).len()).sum()
        });
    }
    let mut r = Xoshiro::new(9);
    time("one turn (random)", &mut |b| {
        let c0 = b.legal_choices(0, false);
        let c1 = b.legal_choices(1, false);
        let ch = [c0[r.random(c0.len() as u32) as usize], c1[r.random(c1.len() as u32) as usize]];
        let mut t = *b;
        let mut r2 = Xoshiro::new(r.next_u64());
        let mut cx = Ctx::new(&mut r2);
        advance(&mut t, &mut cx, ch);
        t.turn as usize
    });
    if vgc::search::human::model().is_some() {
        // what the move race pays for: four turns as people play them, then the evaluation
        let mut seed = 0u64;
        time("four turns as people", &mut |b| {
            seed += 1;
            let mut t = *b;
            let mut r = Xoshiro::new(seed);
            let mut p = [1u64, 2].map(|k| HumanPlayer { rng: Xoshiro::new(seed ^ k << 40), greedy_pick: false, old: false, net: None, power: 1.0, send: false });
            let mut n = 0;
            while n < 4 && !t.ended && t.request == RequestKind::Move {
                let c = [p[0].choose(&t, 0), p[1].choose(&t, 1)];
                advance(&mut t, &mut Ctx::new(&mut r), c);
                n += 1;
            }
            n + (eval::evaluate(&t) > 2.0) as usize
        });
    }
    println!("Battle is {} bytes", std::mem::size_of::<Battle>());
}
