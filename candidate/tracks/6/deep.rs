//! Track 6, deeper cells in the plan table. Goes into `salamence/src/bin/` of v1.6 with `candidate/build/garchomp.patch` (see run.sh).
//! `deep time R8 TEAMS SEED N`: N previews of g3 on the clock (6.8 s less the program's 60 ms), how many searches each made.
//! `deep play R8 TEAMS SEED OUT THREADS PN STEPSA STEPSB BATTLE FIRST LAST`: pairs FIRST..LAST. A and B are g3 but for the steps of a preview search;
//!   both make PN preview searches (no clock) and BATTLE steps a move. Two games a pair, seat and team swapped. One line a game:
//!   pair game score-of-A turns planA planB searchesA searchesB secondsA secondsB
//! `deep same R8 TEAMS SEED OUT THREADS PN STEPS FIRST LAST`: each pairing's preview twice, other dice. One line:
//!   pairing plan1 plan2 mix1 mix2   (mix: plan=share, shares from 0.01 up)
use salamence::{player::Sal, preview};
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::Player;
use vgc::sim::{choice::TeamChoice, Ctx};
use vgc::state::*;
type Team = Vec<vgc::team::PokemonSet>;

fn g3(r8: &str, battle: usize, seed: u64) -> Sal {
    Sal::new(&format!("sal:{r8}:floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:w8=1:steps={battle}"), seed)
}
/// The preview of `Sal::team_preview` with the wide network (both the table and the searches), with the steps, searches and time given.
fn plan(s: &mut Sal, b: &Battle, side: usize, steps: usize, pn: usize, time: Duration, seed: u64) -> preview::Picked {
    let mut p = s.p.clone(); p.steps = steps; p.mine = 12; p.theirs = 12; p.time = Duration::from_secs(600); p.pn = pn;
    let (n, st) = s.wide.as_mut().expect("pvnet");
    preview::preview(n, st, &[(1.0, *b)], side, time, &p, 0, seed, None, s.habit.as_ref(), None)
}
fn name(c: TeamChoice) -> String { c.0.iter().map(|i| char::from(b'1' + i)).collect() }
fn mix(f: &preview::Picked) -> String { f.mix.iter().filter(|x| x.1 >= 0.01).map(|(c, p)| format!("{}={p:.3}", name(*c))).collect::<Vec<_>>().join(",") }
fn pairing(teams: &[(String, Team)], seed: u64, g: usize) -> (usize, usize, Xoshiro) {
    let mut r = Xoshiro::new(seed.wrapping_mul(7919).wrapping_add(g as u64));
    let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
    (x, y, r)
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (mode, r8) = (a[1].as_str(), a[2].as_str());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[3]).unwrap()).unwrap();
    let seed: u64 = a[4].parse().unwrap();
    let u = |i: usize| a[i].parse::<usize>().unwrap();
    if mode == "time" {
        for g in 0..u(5) {
            let (x, y, mut r) = pairing(&teams, seed, g);
            let b = Battle::new([&teams[x].1, &teams[y].1]);
            let mut s = g3(r8, 1, r.next_u64());
            let t = Instant::now();
            let f = plan(&mut s, &b, g % 2, 40, 0, Duration::from_millis(6740), r.next_u64());
            println!("{g} searches {} seconds {:.2}", f.refined, t.elapsed().as_secs_f64());
        }
        return;
    }
    let (out, threads) = (&a[5], u(6));
    let old = std::fs::read_to_string(out).unwrap_or_default();
    let done: std::collections::HashSet<(usize, usize)> = old.lines().filter_map(|l| { let mut w = l.split(' '); let g = w.next()?.parse().ok()?; Some((g, if mode == "play" { w.next()?.parse().ok()? } else { 0 })) }).collect();
    let file = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(out).unwrap());
    let (first, last) = if mode == "play" { (u(11), u(12)) } else { (u(9), u(10)) };
    let next = AtomicUsize::new(0);
    let jobs: Vec<(usize, usize)> = (first..=last).flat_map(|g| (0..if mode == "play" { 2 } else { 1 }).map(move |k| (g, k))).filter(|j| !done.contains(j)).collect();
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| loop {
        let Some(&(g, k)) = jobs.get(next.fetch_add(1, Ordering::SeqCst)) else { break };
        let (x, y, mut r) = pairing(&teams, seed, g);
        // each game of a pair has dice of its own
        for _ in 0..k * 8 { r.next_u64(); }
        let b = Battle::new([&teams[x].1, &teams[y].1]);
        let far = Duration::from_secs(36000);
        let line = if mode == "same" {
            let (pn, steps) = (u(7), u(8));
            let mut s = g3(r8, 1, r.next_u64());
            let side = g % 2;
            let f = plan(&mut s, &b, side, steps, pn, far, r.next_u64());
            let h = plan(&mut s, &b, side, steps, pn, far, r.next_u64());
            format!("{g} {} {} {} {}", name(preview::take(&f.mix, 1.0, &mut r)), name(preview::take(&h.mix, 1.0, &mut r)), mix(&f), mix(&h))
        } else {
            let (pn, steps, battle) = (u(7), [u(8), u(9)], u(10));
            let mut p = [g3(r8, battle, r.next_u64()), g3(r8, battle, r.next_u64())];   // A, B
            let gs = r.next_u64();
            let seat = [k, 1 - k];   // the seat of A, of B
            let mut picks = [TeamChoice([0; 4]); 2]; let mut found = [0usize; 2]; let mut secs = [0f64; 2];
            for i in 0..2 {
                let t = Instant::now();
                let f = plan(&mut p[i], &b, seat[i], steps[i], pn, far, r.next_u64());
                picks[i] = preview::take(&f.mix, 1.0, &mut r); found[i] = f.refined; secs[i] = t.elapsed().as_secs_f64();
            }
            let mut by = [picks[0]; 2]; by[seat[0]] = picks[0]; by[seat[1]] = picks[1];
            let mut t = b; let mut gr = Xoshiro::new(gs); t.team_preview(&mut Ctx::new(&mut gr), by);
            let [pa, pb] = &mut p;
            let (first_p, second_p) = if k == 0 { (pa, pb) } else { (pb, pa) };
            let mut n = 0;
            while !t.ended && n < 400 {
                n += 1;
                let c0 = first_p.choose(&t, 0); let c1 = second_p.choose(&t, 1);
                first_p.observe(&t, 0, c1); second_p.observe(&t, 1, c0);
                t.choose(&mut Ctx::new(&mut gr), [c0, c1]);
            }
            let w0 = match t.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
            format!("{g} {k} {} {} {} {} {} {} {:.1} {:.1}", if k == 0 { w0 } else { 1.0 - w0 }, t.turn, name(picks[0]), name(picks[1]), found[0], found[1], secs[0], secs[1])
        };
        let mut f = file.lock().unwrap(); writeln!(f, "{line}").unwrap();
    }); });
}
