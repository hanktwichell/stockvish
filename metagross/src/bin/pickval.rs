//! What leaning on `picks.rs` at the preview would have been worth against what ladder opponents did bring:
//! `pickval NET PICKS TEAMS THREADS SHARE...`. TEAMS (exp/ladder/pairs.js): sheets in twos, ours then theirs; theirs is named
//! `opponent/their two leads/all of theirs seen`. For each share, points of win chance of our mix against what they brought (every plan that fits
//! what was seen, by the model's odds; 24-step searches) more than without leaning, and what it gives up against best play (first guesses).
use metagross::{picks::Picks, player::judge, preview::*, search::*};
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
use std::time::Duration;
use vgc::state::*;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 6 { eprintln!("pickval NET PICKS TEAMS THREADS SHARE..."); std::process::exit(2); }
    let shares: Vec<f32> = std::iter::once(0.0).chain(a[5..].iter().map(|x| x.parse().unwrap())).collect();
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[3]).unwrap()).unwrap();
    let pk = Picks::load(&a[2]).unwrap();
    let next = AtomicUsize::new(0);
    let all: Mutex<Vec<(String, Vec<[f32; 2]>)>> = Mutex::new(vec![]);
    std::thread::scope(|sc| for _ in 0..a[4].parse::<usize>().unwrap() { sc.spawn(|| {
        let mut jd = judge(&a[1]);
        let opts = options(6);
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if 2 * g + 1 >= teams.len() { break; }
            let (us, th) = (&teams[2 * g], &teams[2 * g + 1]);
            if us.1.len() != 6 || th.1.len() != 6 { continue; }
            let w: Vec<&str> = th.0.split('/').collect();
            let num = |s: &str| s.bytes().map(|c| c - b'0').collect::<Vec<u8>>();
            let (l, seen) = (num(w[1]), num(w[2]));
            let b = Battle::new([&us.1, &th.1]);
            let q = pk.of(&b, 1, &opts);
            let mut real: Vec<(usize, f32)> = (0..90).filter(|&j| { let o = opts[j].0; (o[0] == l[0] && o[1] == l[1] || o[0] == l[1] && o[1] == l[0]) && seen.iter().all(|x| o.contains(x)) }).map(|j| (j, q[j])).collect();
            let z: f32 = real.iter().map(|x| x.1).sum();
            if real.is_empty() || z <= 0.0 { continue; }
            for x in real.iter_mut() { x.1 /= z }
            let seed = 77 + g as u64;
            let table: Vec<f32> = (0..90).flat_map(|i| { let ts: Vec<Battle> = (0..90).map(|j| start(&b, [opts[i], opts[j]], seed)).collect(); jd.values(&ts) }).collect();
            let mixes: Vec<Vec<f32>> = shares.iter().map(|&s| preview_known(jd.as_mut(), &[(1.0, b)], 0, Duration::ZERO, &Params::default(), 0, seed, if s > 0.0 { Some((&q[..], s)) } else { None }, None).mix.iter().map(|x| if x.1 < 0.02 { 0.0 } else { x.1 }).collect()).collect();
            let mut val = vec![f32::NAN; 90];
            let mut p = Params::default(); p.steps = 24; p.time = Duration::from_secs(60);
            for i in 0..90 { if mixes.iter().any(|m| m[i] > 0.0) {
                val[i] = real.iter().map(|&(j, c)| { let t = start(&b, [opts[i], opts[j]], seed ^ 0xabcd); c * Search::new(jd.as_mut(), p.clone(), seed ^ (i * 90 + j) as u64).run(&[(1.0, t)], 0, None).value }).sum();
            } }
            let r = mixes.iter().map(|m| {
                let z: f32 = m.iter().sum();
                let v = (0..90).filter(|&i| m[i] > 0.0).map(|i| m[i] / z * val[i]).sum::<f32>();
                let worst = (0..90).map(|j| (0..90).map(|i| m[i] / z * table[i * 90 + j]).sum::<f32>()).fold(f32::MAX, f32::min);
                [v, worst]
            }).collect();
            all.lock().unwrap().push((w[0].to_string(), r));
        }
    }); });
    let all = all.into_inner().unwrap();
    // by opponent: games against one opponent hang together
    println!("{} games, without leaning {:.1}%", all.len(), 100.0 * all.iter().map(|x| x.1[0][0]).sum::<f32>() / all.len() as f32);
    for (k, s) in shares.iter().enumerate().skip(1) {
        let n = all.len() as f32;
        let mean = |c: usize| all.iter().map(|x| x.1[k][c] - x.1[0][c]).sum::<f32>() / n;
        let m = mean(0);
        let mut by: std::collections::HashMap<&str, f32> = Default::default();
        for x in &all { *by.entry(&x.0).or_default() += x.1[k][0] - x.1[0][0] - m }
        let se = by.values().map(|x| x * x).sum::<f32>().sqrt() / n;
        println!("share {s}: {:+.2} ± {:.2} points against what they brought ({} opponents), {:+.2} against best play", 100.0 * m, 196.0 * se, by.len(), 100.0 * mean(1));
    }
}
