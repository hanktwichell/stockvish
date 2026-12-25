//! What a search does with more time, position by position (`panel/gap/README.md`).
//! `shape MGNET SALNET TEAMS POSITIONS THREADS SEED OUT SEEDS MS... [ref=MS]`
//! Positions come from quick games (Metagross against itself, 24 steps a move, random fours), one move decision of a
//! random turn and side from each. Each is then searched by Metagross (through `searchx`, the copy of its search that
//! also reports the tree's shape) and by Salamence, SEEDS times at each of MS milliseconds, and twice at `ref` as each
//! engine's own long answer. One line of JSON a position is appended to OUT; positions already there are skipped.
#[path = "../searchx.rs"]
mod searchx;
use salamence::player::Sal;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::choice::Choice;
use vgc::sim::Ctx;
use vgc::state::*;

fn list(b: &Battle, side: usize, mix: &[(Choice, f32)], each: &[f32]) -> String {
    let v: Vec<String> = mix.iter().zip(each).map(|((c, p), e)| format!("[\"{}\",{:.4},{:.4}]", b.choice_string(side, c), p, e)).collect();
    format!("[{}]", v.join(","))
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 10 { eprintln!("shape MGNET SALNET TEAMS POSITIONS THREADS SEED OUT SEEDS MS... [ref=MS]"); std::process::exit(2); }
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[3]).unwrap()).unwrap();
    let (npos, threads, seed, seeds): (usize, usize, u64, usize) = (a[4].parse().unwrap(), a[5].parse().unwrap(), a[6].parse().unwrap(), a[8].parse().unwrap());
    let mut budgets: Vec<(u64, usize, bool)> = a[9..].iter().filter(|x| !x.starts_with("ref=")).map(|x| (x.parse().unwrap(), seeds, false)).collect();
    if let Some(r) = a[9..].iter().find_map(|x| x.strip_prefix("ref=")) { budgets.push((r.parse().unwrap(), 2, true)) }
    let mut done = vec![false; npos];
    for l in std::fs::read_to_string(&a[7]).unwrap_or_default().lines() { if let Some(g) = l.split("\"g\":").nth(1).and_then(|x| x.split(',').next()).and_then(|x| x.parse::<usize>().ok()) { if g < npos { done[g] = true } } }
    let next = AtomicUsize::new(0);
    let out = Mutex::new(0usize);
    let limit: f64 = std::env::var("GAP_SECS").ok().and_then(|x| x.parse().ok()).unwrap_or(f64::MAX);
    let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (next, teams, a, done, out, budgets) = (&next, &teams, &a, &done, &out, &budgets); sc.spawn(move || {
        let mut judge = metagross::player::judge(&a[1]);
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= npos || t0.elapsed().as_secs_f64() > limit { break; }
            if done[g] { continue; }
            let mut r = Xoshiro::new(seed.wrapping_mul(104_729).wrapping_add(g as u64));
            // a quick game; every move decision where both sides have a real choice is a candidate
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
                    let mut p = metagross::search::Params::default(); p.steps = 24; p.time = Duration::from_secs(60);
                    let f = metagross::search::Search::new(judge.as_mut(), p, r.next_u64()).run(&[(1.0, b)], s, None);
                    ch.push(metagross::search::take(&f.mix, 0.15, &mut r));
                }
                b.choose(&mut Ctx::new(&mut gr), [ch[0], ch[1]]);
            }
            if cand.is_empty() { continue; }
            let b = cand[r.random(cand.len() as u32) as usize];
            let side = r.random(2) as usize;
            let mut runs = vec![];
            let mut sal = Sal::new(&format!("sal:{}", a[2]), r.next_u64());
            for &(ms, k, is_ref) in budgets.iter() {
                for q in 0..k {
                    let s = r.next_u64();
                    let before = judge.count();
                    let mut p = searchx::Params::default(); p.time = Duration::from_millis(ms);
                    let f = searchx::Search::new(judge.as_mut(), p, s).run(&[(1.0, b)], side, None);
                    let sh = &f.shape;
                    runs.push(format!("{{\"e\":\"mg\",\"ms\":{ms},\"ref\":{is_ref},\"q\":{q},\"steps\":{},\"depth\":{:.3},\"evals\":{},\"value\":{:.4},\"mix\":{},\"by_depth\":{:?},\"cells\":{},\"visited\":{},\"max_vis\":{},\"max_samp\":{},\"mean_samp\":{:.2},\"top10\":{:.3},\"inner\":{:.1},\"menu\":{:?}}}",
                        f.steps, f.depth, f.evals - before, f.value, list(&b, side, &f.mix, &f.each), sh.by_depth, sh.cells, sh.visited, sh.max_vis, sh.max_samp, sh.mean_samp, sh.top10, sh.inner, sh.menu));
                    let mut p = sal.p.clone(); p.time = Duration::from_millis(ms); p.types = sal.belief.types();
                    let f = salamence::search::Search::new(sal.net, &mut sal.st, p, s).run(&[(1.0, b)], side, None);
                    runs.push(format!("{{\"e\":\"sal\",\"ms\":{ms},\"ref\":{is_ref},\"q\":{q},\"steps\":{},\"depth\":{:.3},\"evals\":{},\"value\":{:.4},\"mix\":{}}}", f.steps, f.depth, f.sims, f.value, list(&b, side, &f.mix, &f.each)));
                }
            }
            // the network's own first guesses of our choices, for what the menus leave out
            let s = judge.see(&b, true);
            let pri: Vec<String> = s.legal[side].iter().zip(&s.prior[side]).map(|(c, p)| format!("[\"{}\",{:.4}]", b.choice_string(side, c), p)).collect();
            let line = format!("{{\"g\":{g},\"turn\":{},\"side\":{side},\"legal\":[{},{}],\"prior\":[{}],\"runs\":[{}]}}\n", b.turn, s.legal[side].len(), s.legal[1 - side].len(), pri.join(","), runs.join(","));
            let mut v = out.lock().unwrap();
            std::fs::OpenOptions::new().create(true).append(true).open(&a[7]).and_then(|mut f| f.write_all(line.as_bytes())).expect("writing OUT");
            *v += 1;
            if *v % 10 == 0 { eprintln!("{} positions, {:.0} s", *v, t0.elapsed().as_secs_f64()) }
        }
    }); });
}
