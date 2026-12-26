//! How far a search's move is from a very long search's answer, position by position (`panel/gap/README.md`, long thinking).
//! `conv NET TEAMS POSITIONS THREADS SEED OUT REFSTEPS SEEDS SETTINGS...`
//! Positions come from quick games (Metagross against itself, 64 steps a move, random fours), one move decision of a random
//! turn and side from each. Each is searched twice by the plain search with REFSTEPS steps (the reference and its twin, which
//! shows the reference's own noise), then SEEDS times with each of SETTINGS (as in a player's name, e.g. `steps=1000:voi=0.03`).
//! For every search: the likeliest choice of its strategy, whether it is the reference's, and how much worse the reference
//! rates it than its own likeliest choice (`each`, the choice's value against the other side's strategy in the reference).
//! One line of JSON a position is appended to OUT; positions already there are skipped. Measuring only.
use metagross::player::Mg;
use metagross::search::{run_many, take, Params, Search};
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::choice::Choice;
use vgc::sim::Ctx;
use vgc::state::*;

fn top(mix: &[(Choice, f32)]) -> usize { (0..mix.len()).max_by(|&a, &b| mix[a].1.partial_cmp(&mix[b].1).unwrap()).unwrap() }

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 10 { eprintln!("conv NET TEAMS POSITIONS THREADS SEED OUT REFSTEPS SEEDS SETTINGS..."); std::process::exit(2); }
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[2]).unwrap()).unwrap();
    let (npos, threads, seed, refsteps, seeds): (usize, usize, u64, usize, usize) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap(), a[7].parse().unwrap(), a[8].parse().unwrap());
    let specs: Vec<String> = a[9..].to_vec();
    let mut done = vec![false; npos];
    for l in std::fs::read_to_string(&a[6]).unwrap_or_default().lines() { if let Some(g) = l.split("\"g\":").nth(1).and_then(|x| x.split(',').next()).and_then(|x| x.parse::<usize>().ok()) { if g < npos { done[g] = true } } }
    let next = AtomicUsize::new(0);
    let out = Mutex::new(0usize);
    let limit: f64 = std::env::var("GAP_SECS").ok().and_then(|x| x.parse().ok()).unwrap_or(f64::MAX);
    let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (next, teams, a, done, out, specs) = (&next, &teams, &a, &done, &out, &specs); sc.spawn(move || {
        let mut judge = metagross::player::judge(&a[1]);
        let ps: Vec<Params> = specs.iter().map(|s| { let mut p = Mg::new(&format!("mg:{}:{}", a[1], s), 1).p.clone(); p.time = Duration::from_secs(600); p }).collect();
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= npos || t0.elapsed().as_secs_f64() > limit { break; }
            if done[g] { continue; }
            let mut r = Xoshiro::new(seed.wrapping_mul(104_729).wrapping_add(g as u64));
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let mut b = Battle::new([&teams[x].1, &teams[y].1]);
            let picks = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
            let mut gr = Xoshiro::new(r.next_u64());
            b.team_preview(&mut Ctx::new(&mut gr), picks);
            let mut cand: Vec<Battle> = vec![];
            let mut n = 0;
            while !b.ended && n < 300 {
                n += 1;
                let l = [b.legal_choices(0, true), b.legal_choices(1, true)];
                if b.request == RequestKind::Move && l[0].len() > 1 && l[1].len() > 1 { cand.push(b) }
                let mut ch = vec![];
                for s in 0..2 {
                    if l[s].len() == 1 { ch.push(l[s][0]); continue; }
                    let mut p = Params::default(); p.steps = 64; p.time = Duration::from_secs(60);
                    let f = Search::new(judge.as_mut(), p, r.next_u64()).run(&[(1.0, b)], s, None);
                    ch.push(take(&f.mix, 0.15, &mut r));
                }
                b.choose(&mut Ctx::new(&mut gr), [ch[0], ch[1]]);
            }
            if cand.is_empty() { continue; }
            let b = cand[r.random(cand.len() as u32) as usize];
            let side = r.random(2) as usize;
            let mut p = Params::default(); p.steps = refsteps; p.time = Duration::from_secs(600);
            let f0 = Search::new(judge.as_mut(), p.clone(), r.next_u64()).run(&[(1.0, b)], side, None);
            let f1 = Search::new(judge.as_mut(), p, r.next_u64()).run(&[(1.0, b)], side, None);
            // how the reference rates a choice: its value there below the value of the reference's own likeliest (-1: not on its menu)
            let short = |c: &Choice| f0.mix.iter().position(|m| m.0 == *c).map_or(-1.0, |i| f0.each[top(&f0.mix)] - f0.each[i]);
            let best = f0.each.iter().cloned().fold(f32::MIN, f32::max) - f0.each[top(&f0.mix)];
            let t1 = f1.mix[top(&f1.mix)].0;
            let mut runs = vec![];
            for (z, p) in ps.iter().enumerate() {
                let mut v = vec![];
                for _ in 0..seeds {
                    let f = run_many(judge.as_mut(), p, r.next_u64(), &[(1.0, b)], side, None);
                    let c = f.mix[top(&f.mix)].0;
                    v.push(format!("[{},{:.4},{:.3},{:.2},{:.4}]", (c == f0.mix[top(&f0.mix)].0) as u8, short(&c), f.mix[top(&f.mix)].1, f.depth, f.value));
                }
                runs.push(format!("\"{}\":[{}]", specs[z], v.join(",")));
            }
            let line = format!("{{\"g\":{g},\"turn\":{},\"side\":{side},\"ref\":[{:.3},{:.4},{:.2},{:.4}],\"twin\":[{},{:.4}],\"runs\":{{{}}}}}\n",
                b.turn, f0.mix[top(&f0.mix)].1, best, f0.depth, f0.value, (t1 == f0.mix[top(&f0.mix)].0) as u8, short(&t1), runs.join(","));
            let mut v = out.lock().unwrap();
            std::fs::OpenOptions::new().create(true).append(true).open(&a[6]).and_then(|mut f| f.write_all(line.as_bytes())).expect("writing OUT");
            *v += 1;
            if *v % 10 == 0 { eprintln!("{} positions, {:.0} s", *v, t0.elapsed().as_secs_f64()) }
        }
    }); });
}
