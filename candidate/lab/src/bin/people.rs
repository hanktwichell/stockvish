//! `people EVENTS TEAMS SALNET OUT THREADS`: what Salamence v1.4 expects at team preview of real players in sets of three. EVENTS and TEAMS from `people_prep.py`.
//! For each preview its own forecast over the 90 plans: its model of ladder players' picks, moved by the earlier games of that set alone (0.9 a game since, 4 times as the team is the same, 0.35 for a game they lost), as in `sets.rs` way 0.
//! A line: the line's number in EVENTS, the trust v1.4 puts in it, the 90 chances. The order of the plans is `options(6)`: the first line of OUT gives them, leads first. Resumable by team pairing.
use lab::*;
use salamence::{habit::Habit, net::Store, past::Past, preview::{options, start}, search::{solve, Game}};
use std::{collections::{BTreeMap, HashSet}, io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}};
use vgc::{rng::{Rng, Xoshiro}, sim::choice::TeamChoice, state::*};

fn pl(x: &str) -> Vec<u8> { x.split('+').map(|y| y.parse().unwrap()).collect() }
/// `Past::theirs` of v1.4, as in `sets.rs`.
fn theirs(p: &Past, opts: &[TeamChoice], base: &[f32], k: f32) -> Vec<f32> {
    let same = |c: &TeamChoice, l: &[u8; 2]| c.0[..2].contains(&l[0]) && c.0[..2].contains(&l[1]);
    let led: Vec<f32> = opts.iter().map(|c| p.leads.iter().filter(|(l, _)| same(c, l)).map(|x| x.1).sum()).collect(); let was = |i: u8| (p.brought[i as usize % 6] + 4.0 / 3.0) / (p.n + 2.0);
    let back: Vec<f32> = opts.iter().zip(base).map(|(c, b)| (b + 1e-4) * was(c.0[2]) * was(c.0[3])).collect(); let sum = |x: &[f32], c: &TeamChoice| opts.iter().zip(x).filter(|(o, _)| same(o, &[c.0[0], c.0[1]])).map(|x| x.1).sum::<f32>();
    let mut q: Vec<f32> = opts.iter().enumerate().map(|(j, c)| (led[j] + k * sum(base, c)) / (p.n + k) * back[j] / sum(&back, c)).collect(); let t: f32 = q.iter().sum(); for x in &mut q { *x /= t.max(1e-9) } q
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let teams = read_teams(&a[2]); let o = options(6); let k = o.len(); let ev = std::fs::read_to_string(&a[1]).unwrap();
    let mut by: BTreeMap<(usize, usize), Vec<(usize, Vec<(Vec<u8>, Vec<u8>, f32)>)>> = BTreeMap::new();
    for (n, l) in ev.lines().enumerate() { let w: Vec<&str> = l.split(' ').collect(); by.entry((w[5].parse().unwrap(), w[6].parse().unwrap())).or_default().push((n, w[9..].chunks(3).map(|x| (pl(x[0]), pl(x[1]), x[2].parse().unwrap())).collect())) }
    let old = std::fs::read_to_string(&a[4]).unwrap_or_default(); let done: HashSet<usize> = old.lines().filter(|l| l.split(' ').count() == k + 2).filter_map(|l| l.split(' ').next()?.parse().ok()).collect();
    let mut f = std::fs::OpenOptions::new().create(true).append(true).open(&a[4]).unwrap(); if old.is_empty() { writeln!(f, "plans {}", o.iter().map(|c| c.0[..4].iter().map(|x| x.to_string()).collect::<String>()).collect::<Vec<_>>().join(" ")).unwrap() }
    let out = Mutex::new(f); let jobs: Vec<_> = by.iter().filter(|(_, v)| v.iter().any(|e| !done.contains(&e.0))).collect(); let next = AtomicUsize::new(0);
    let habit = Habit::load(concat!(env!("CARGO_MANIFEST_DIR"), "/w/mg/salamence/nets/habit.json")).unwrap();
    std::thread::scope(|sc| for _ in 0..a[5].parse::<usize>().unwrap() { sc.spawn(|| {
        let sal = salamence::player::Sal::new(&format!("sal:{}:learn=1", a[3]), 0);
        loop {
            let j = next.fetch_add(1, Ordering::SeqCst); if j >= jobs.len() { break } let ((us, foe), evs) = jobs[j]; let mut r = Xoshiro::new(0x9e09_0000 + (*us * 100_000 + *foe) as u64);
            let b = Battle::new([&teams[*us].1, &teams[*foe].1]); let mut st = Store::new(); let s0 = r.next_u64(); let mut raw = vec![];
            for i in &o { let row: Vec<Battle> = o.iter().map(|j| start(&b, [*i, *j], s0)).collect(); raw.extend(sal.net.values(&row.iter().collect::<Vec<_>>(), &mut st)) }
            let mut g = Game::new([k, k]); g.m = raw.clone(); solve(&mut g, 600);
            let x: Vec<f32> = (0..k).map(|q| 1.0 - (0..k).map(|i| g.mix[0][i] * raw[i * k + q]).sum::<f32>()).collect(); let y: Vec<f32> = (0..k).map(|q| 1.0 - (0..k).map(|i| raw[i * k + q]).sum::<f32>() / k as f32).collect(); let wont = habit.odds(&b, 1, &o, &g.mix[1], [&x, &y]);
            let mut s = String::new();
            for (n, old) in evs { if done.contains(n) { continue }
                let mut past = Past::default(); for (q, (l, f, won)) in old.iter().enumerate() { let w = 0.9f32.powi((old.len() - 1 - q) as i32) * 4.0 * if *won == 0.0 { 0.35 } else { 1.0 }; let l = [l[0], l[1]]; past.n += w; if let Some(z) = past.leads.iter_mut().find(|z| z.0 == l) { z.1 += w } else { past.leads.push((l, w)) } for f in f { past.brought[*f as usize] += w } }
                let h = theirs(&past, &o, &wont, 6.0); s.push_str(&format!("{n} {:.3} {}\n", (past.n / (past.n + 6.0)).min(0.9).max(0.5), h.iter().map(|x| format!("{x:.6}")).collect::<Vec<_>>().join(" ")));
            }
            out.lock().unwrap().write_all(s.as_bytes()).unwrap();
        }
    }); });
}
