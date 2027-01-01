//! What a preview's cells are worth, three ways: `pvdata NET TEAMS PAIRINGS CELLS STEPS THREADS SEED > FILE`.
//! For pairings of two random teams, CELLS different cells (plan against plan; half drawn as the first table's strategies lean, half
//! evenly): the network's first guess, two searches as the preview makes them (24 steps, 10 wide), and one of STEPS steps, the yardstick.
//! Lines: pairing, our leads and back (4), theirs (4), the chance both strategies gave the cell, guess, search, search, yardstick.
use metagross::{player::judge, preview::*, search::*};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Duration;
use vgc::rng::{Rng, Xoshiro};
use vgc::state::*;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 8 { eprintln!("pvdata NET TEAMS PAIRINGS CELLS STEPS THREADS SEED"); std::process::exit(2); }
    let n = |i: usize| a[i].parse::<usize>().unwrap();
    let (pairings, cells, steps, threads, seed) = (n(3), n(4), n(5), n(6), n(7) as u64);
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[2]).unwrap()).unwrap();
    let next = AtomicUsize::new(0);
    std::thread::scope(|sc| for _ in 0..threads { let (next, teams, a) = (&next, &teams, &a); sc.spawn(move || {
        let mut jd = judge(&a[1]);
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= pairings { break; }
            let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(g as u64));
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let b = Battle::new([&teams[x].1, &teams[y].1]);
            let first = preview(jd.as_mut(), &[(1.0, b)], 0, Duration::ZERO, &Params::default(), 0, r.next_u64());
            let (p, q): (Vec<f32>, Vec<f32>) = (first.mix.iter().map(|x| x.1).collect(), first.theirs.iter().map(|x| x.1).collect());
            let mut had = std::collections::HashSet::new();
            let (mut out, mut tries) = (String::new(), 0);
            while had.len() < cells.min(p.len() * q.len()) && tries < cells * 50 {
                tries += 1;
                let (i, j) = if tries % 2 == 0 { (draw(&p, &mut r), draw(&q, &mut r)) } else { (r.random(p.len() as u32) as usize, r.random(q.len() as u32) as usize) };
                if had.contains(&(i, j)) { continue; }
                let t = start(&b, [first.mix[i].0, first.theirs[j].0], r.next_u64());
                if t.ended { continue; }
                had.insert((i, j));
                let guess = jd.values(&[t])[0];
                let mut look = |s: usize, m: usize, r: &mut Xoshiro| {
                    let mut k = Params::default(); k.steps = s; k.mine = m; k.theirs = m.min(14); k.time = Duration::from_secs(60);
                    let t = start(&b, [first.mix[i].0, first.theirs[j].0], r.next_u64());
                    Search::new(jd.as_mut(), k, r.next_u64()).run(&[(1.0, t)], 0, None).value
                };
                let v = [look(24, 10, &mut r), look(24, 10, &mut r), look(steps, 16, &mut r)];
                let c = |c: &[u8]| c.iter().map(|x| x.to_string()).collect::<Vec<_>>().join("\t");
                out += &format!("{g}\t{}\t{}\t{:.5}\t{guess:.4}\t{:.4}\t{:.4}\t{:.4}\n", c(&first.mix[i].0.0), c(&first.theirs[j].0.0), p[i] * q[j], v[0], v[1], v[2]);
            }
            print!("{out}");
        }
    }); });
}
