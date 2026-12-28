//! `rehearse NARROW WIDE MG LEAN TEAMS OUT FIRST LAST THREADS SEED GAMES K N DECIDE`: can very quick games, played inside our own preview, tell which of our few best plans really wins more?
//! A pairing: two random teams, side 0 prepares as v1.5 does (WIDE at preview, 6.8 s, leaning by LEAN on v1.4's model of ladder players). Its K likeliest plans are looked at, against the four and leads it expects from the other side (`Picked::guess`, which is all it can know at the table):
//! what WIDE says, what NARROW says, N quick games by NARROW's policy alone with both sides drawing their moves, and N with the likeliest moves. Then the truth, which it can't know: GAMES games by searching players (100 steps, NARROW) against plans drawn from v1.4's kind of preview (side 1, NARROW), and GAMES by Metagross's search and preview (MG).
//! The same draws of theirs for every plan of ours, in the quick games as in the true ones. A line: pairing, our team, their team, place of the plan (0 = the one played today), plan, its share in our mix, WIDE's and NARROW's win chance, quick games drawn, quick games likeliest, wins of GAMES against the first, against the second; then the seconds the N drawn games took, the share won in the first DECIDE of them (what fits into three seconds of a preview: this one decides), and the place in our list of the plan that a preview of only 3.8 s would play (-1: not among them). Resumable by pairing.
use lab::*;
use salamence::net::{Net, Store};
use salamence::preview::{options, preview, start, HABIT};
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::Player;
use vgc::sim::{choice::{Choice, TeamChoice}, Ctx};
use vgc::state::*;

fn make(s: &str, seed: u64) -> Box<dyn Player> { if s.starts_with("mg:") { Box::new(metagross::player::Mg::new(s, seed)) } else { salamence::player::from_spec(s, seed) } }
fn play(x: &str, y: &str, mut b: Battle, r: &mut Xoshiro) -> f32 {
    let mut p = [make(x, r.next_u64()), make(y, r.next_u64())]; let mut gr = Xoshiro::new(r.next_u64()); let mut k = 0;
    while !b.ended && k < 200 { k += 1; let c = [0, 1].map(|s| { let l = b.legal_choices(s, false); if l.len() == 1 { l[0] } else { p[s].choose(&b, s) } }); b.choose(&mut Ctx::new(&mut gr), c); }
    match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }
}
/// A game by the network's policy alone, for both sides; `top`: the likeliest move, else drawn from its shares.
fn quick(net: &Net, st: &mut Store, mut b: Battle, top: bool, r: &mut Xoshiro) -> f32 {
    let mut k = 0;
    while !b.ended && k < 100 {
        k += 1; if st.full() { *st = Store::new() } let l = [0, 1].map(|s| b.legal_choices(s, false)); let z = net.see(&b, st);
        let c = [0, 1].map(|s| if l[s].len() == 1 { l[s][0] } else { let m: Vec<(Choice, f32)> = l[s].iter().copied().zip(net.policy(&b, &z, st, s, &l[s])).collect(); salamence::search::take(&m, if top { 1.0 } else { 0.0 }, r) });
        b.choose(&mut Ctx::new(r), c);
    }
    match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let u = |i: usize| a[i].parse::<usize>().unwrap(); let lean: f32 = a[4].parse().unwrap(); let teams = read_teams(&a[5]);
    let (first, last, threads, seed, games, kk, quicks, decide) = (u(7), u(8), u(9), u(10) as u64, u(11), u(12), u(13), u(14)); assert!(decide > 0 && decide <= quicks); let (narrow, wide) = (salamence::player::net(&a[1]), salamence::player::net(&a[2]));
    let old = std::fs::read_to_string(&a[6]).unwrap_or_default(); let done: std::collections::HashSet<usize> = old.lines().filter_map(|l| l.split(' ').next()?.parse().ok()).collect();
    let habit: &'static salamence::habit::Habit = Box::leak(Box::new(salamence::habit::Habit::load(concat!(env!("CARGO_MANIFEST_DIR"), "/w/mg/salamence/nets/habit.json")).unwrap()));
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[6]).unwrap()); let next = AtomicUsize::new(first);
    let sal = format!("sal:{}:steps=100", a[1]); let mg = format!("mg:{}:steps=100:floor=1", a[3]); let mgp = format!("mg:{}:pv=6800", a[3]);
    std::thread::scope(|sc| for _ in 0..threads { let (teams, out, next, done, sal, mg, mgp) = (&teams, &out, &next, &done, &sal, &mg, &mgp); sc.spawn(move || loop {
        let g = next.fetch_add(1, Ordering::SeqCst); if g > last { break; } if done.contains(&g) { continue; }
        let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
        let (x, y) = loop { let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize); if x != y { break (x, y) } };
        let b = Battle::new([&teams[x].1, &teams[y].1]); let o = options(6);
        let ready = |net: &'static Net, s: usize, seed: u64, ms: u64| { let q = salamence::player::Sal::new(&format!("sal:{}:learn=1", a_net(net, narrow, wide)), 0); let mut p = q.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12; p.time = Duration::from_millis(200); HABIT.set((lean > 0.0).then_some((habit, lean))); preview(net, &mut Store::new(), &[(1.0, b)], s, Duration::from_millis(ms), &p, 0, seed, None) };
        let s1 = r.next_u64(); let ours = ready(wide, 0, s1, 6800); let foe0 = ready(narrow, 1, r.next_u64(), 6800).mix; let short = ready(wide, 0, s1, 3800).mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0;
        let foe1 = { let mut m = metagross::player::Mg::new(mgp, 0); let mut p = m.p.clone(); p.steps = m.psteps; p.mine = m.pm; p.theirs = m.pm; metagross::preview::preview(m.judge.as_mut(), &[(1.0, b)], 1, Duration::from_millis(m.pv), &p, 0, r.next_u64()).mix };
        let mut plans = ours.mix.clone(); plans.sort_by(|a, b| b.1.total_cmp(&a.1)); plans.truncate(kk); while plans.len() > 1 && plans.last().unwrap().1 < 0.02 { plans.pop(); }
        let sp = plans.iter().position(|p| p.0 == short).map_or(-1, |i| i as i32);
        let s0 = r.next_u64(); let on: Vec<&(TeamChoice, f32)> = ours.guess.iter().filter(|t| t.1 > 0.002).collect(); let w: f32 = on.iter().map(|t| t.1).sum();
        let d0: Vec<TeamChoice> = (0..games).map(|_| metagross::preview::take(&foe0, 0.0, &mut r)).collect(); let d1: Vec<TeamChoice> = (0..games).map(|_| metagross::preview::take(&foe1, 0.15, &mut r)).collect(); let dq: Vec<TeamChoice> = (0..quicks).map(|_| metagross::preview::take(&ours.guess, 0.0, &mut r)).collect();
        assert!(o.len() == 90); let mut s = String::new();
        for (q, (c, share)) in plans.iter().enumerate() {
            let row: Vec<Battle> = on.iter().map(|t| start(&b, [*c, t.0], s0)).collect(); let row: Vec<&Battle> = row.iter().collect(); let look = |n: &Net| n.values(&row, &mut Store::new()).iter().zip(&on).map(|(v, t)| v * t.1).sum::<f32>() / w;
            let mut st = Store::new(); let t0 = Instant::now(); let mut e = Xoshiro::new(s0); let won: Vec<f32> = dq.iter().map(|t| { let k = e.next_u64(); quick(narrow, &mut st, start(&b, [*c, *t], k), false, &mut e) }).collect(); let spent = t0.elapsed().as_secs_f64(); let (drawn, few) = (won.iter().sum::<f32>() / quicks as f32, won[..decide].iter().sum::<f32>() / decide as f32);
            let mut e = Xoshiro::new(s0 ^ 1); let top = dq.iter().map(|t| { let k = e.next_u64(); quick(narrow, &mut st, start(&b, [*c, *t], k), true, &mut e) }).sum::<f32>() / quicks as f32;
            let (w0, w1) = if plans.len() < 2 { (-1.0, -1.0) } else { (d0.iter().map(|t| { let k = r.next_u64(); play(sal, sal, start(&b, [*c, *t], k), &mut r) }).sum::<f32>(), d1.iter().map(|t| { let k = r.next_u64(); play(sal, mg, start(&b, [*c, *t], k), &mut r) }).sum::<f32>()) };
            s.push_str(&format!("{g} {x} {y} {q} {}{}{}{} {share:.4} {:.5} {:.5} {drawn:.5} {top:.5} {w0:.1} {w1:.1} {spent:.3} {few:.5} {sp}\n", c.0[0], c.0[1], c.0[2], c.0[3], look(wide), look(narrow)));
        }
        out.lock().unwrap().write_all(s.as_bytes()).unwrap();
    }); });
    let _ = &mg;
}
/// which of the two networks this is, by file name (`Sal::new` wants the name again)
fn a_net(n: &'static Net, narrow: &'static Net, _wide: &'static Net) -> String { let a: Vec<String> = std::env::args().collect(); if std::ptr::eq(n, narrow) { a[1].clone() } else { a[2].clone() } }
