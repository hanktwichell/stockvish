//! The arena with Salamence as a player too (`sal:NET:...`, its own settings): `panel A B PAIRS THREADS SEED TEAMS [same]`.
//! A and B are player specs: `mg:NET:...` (src/player.rs) or one of the shared simulator's players (`vgc::search::player::from_spec`).
//! A pair is two games with the teams swapped; `same`: both games also start from the same random fours instead of each
//! player's own preview. Prints A's score with a 95% interval over pairs.
use metagross::player::Mg;
use salamence::player::Sal;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{from_spec, random_preview, Player};
use vgc::sim::Ctx;
use vgc::state::*;

fn make(spec: &str, seed: u64) -> Box<dyn Player> { if spec.starts_with("mg:") { Box::new(Mg::new(spec, seed)) } else if spec.starts_with("sal:") { Box::new(Sal::new(spec, seed)) } else { from_spec(spec, seed) } }

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 7 { eprintln!("arena A B PAIRS THREADS SEED TEAMS [same]"); std::process::exit(2); }
    let (pairs, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let same = a.get(7).map_or(false, |x| x == "same");
    let next = AtomicUsize::new(0);
    let res = Mutex::new(vec![]);
    let vq = Mutex::new([[0f64; 3]; 3]);
    let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (next, res, teams, a, vq) = (&next, &res, &teams, &a, &vq); sc.spawn(move || {
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= pairs { break; }
            let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(g as u64));
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let fours = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
            let mut score = 0.0;
            let mut turns = 0;
            for game in 0..2 {
                // game 0: A has team x and is side 0; game 1: A has team y and is side 1
                let mut pl = [make(&a[1 + game], r.next_u64()), make(&a[2 - game], r.next_u64())];
                let b0 = Battle::new([&teams[x].1, &teams[y].1]);
                let picks = if same { fours } else { [pl[0].team_preview(&b0, 0), pl[1].team_preview(&b0, 1)] };
                let mut b = b0;
                let mut gr = Xoshiro::new(r.next_u64());
                b.team_preview(&mut Ctx::new(&mut gr), picks);
                let mut n = 0;
                let mut vals: Vec<(u32, f32, f32)> = vec![];
                while !b.ended && n < 300 {
                    n += 1;
                    let ch = [pl[0].choose(&b, 0), pl[1].choose(&b, 1)];
                    // both sides' searched chance that side 0 wins, where both had a real choice
                    if b.request == RequestKind::Move && b.legal_choices(0, true).len() > 1 && b.legal_choices(1, true).len() > 1 { if let (Some(x), Some(y)) = (pl[0].last_value(), pl[1].last_value()) { vals.push((b.turn as u32, x, 1.0 - y)) } }
                    pl[0].observe(&b, 0, ch[1]); pl[1].observe(&b, 1, ch[0]);
                    b.choose(&mut Ctx::new(&mut gr), ch);
                }
                let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                score += if game == 0 { w0 } else { 1.0 - w0 };
                if w0 != 0.5 { let mut q = vq.lock().unwrap(); for (t, x, y) in &vals {
                    let l = |p: f32| { let p = p.clamp(0.01, 0.99) as f64; -(if w0 > 0.5 { p.ln() } else { (1.0 - p).ln() }) };
                    // index: A's value first. In game 0 A is side 0, in game 1 side 1
                    let (la, lb) = if game == 0 { (l(*x), l(*y)) } else { (l(*y), l(*x)) };
                    let k = if *t <= 2 { 0 } else if *t <= 5 { 1 } else { 2 };
                    q[k][0] += 1.0; q[k][1] += la; q[k][2] += lb;
                } }
                turns += b.turn as usize;
            }
            let mut v = res.lock().unwrap();
            v.push((score / 2.0, turns));
            if v.len() % 50 == 0 { eprintln!("{} pairs, {:.1}%, {:.0} s", v.len(), 100.0 * v.iter().map(|x| x.0).sum::<f64>() / v.len() as f64, t0.elapsed().as_secs_f64()) }
        }
    }); });
    let q = vq.into_inner().unwrap();
    for (k, name) in ["turns 1-2", "turns 3-5", "turns 6+"].iter().enumerate() { if q[k][0] > 0.0 { println!("searched value, log loss against the result, {name}: A {:.4}  B {:.4}  ({} positions)", q[k][1] / q[k][0], q[k][2] / q[k][0], q[k][0]) } }
    let v = res.into_inner().unwrap();
    let n = v.len() as f64;
    let m = v.iter().map(|x| x.0).sum::<f64>() / n;
    let se = (v.iter().map(|x| (x.0 - m).powi(2)).sum::<f64>() / (n - 1.0).max(1.0) / n).sqrt();
    println!("{} against {}: {:.1}% ± {:.1} ({} games, {:.1} turns, {:.0} s)", a[1], a[2], 100.0 * m, 196.0 * se, v.len() * 2, v.iter().map(|x| x.1).sum::<usize>() as f64 / (2.0 * n), t0.elapsed().as_secs_f64());
}
