//! Where Metagross's own hopes fall in games it loses to Salamence: `hard A B GAMES THREADS SEED TEAMS OUT [take=2] [drop=0.08] [any]`.
//! A is an `mg:` spec, B a `sal:` spec. From each game A lost, up to `take` positions are kept: those before the largest falls of A's
//! own searched win chance from one move decision to the next (at least `drop`, and the chance between 0.1 and 0.95 before it).
//! `any`: instead, as many random move positions from every game (a control). OUT: src/starts.rs, to start self-play from (`gen starts=`).
//! Only the positions are kept: no move, value or result of either engine goes with them, so a network trained on self-play from
//! them learns from Metagross's own play alone.
use metagross::{player::Mg, starts};
use salamence::player::Sal;
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{random_preview, Player};
use vgc::sim::Ctx;
use vgc::state::*;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 8 { eprintln!("hard A B GAMES THREADS SEED TEAMS OUT [take=2] [drop=0.08] [any]"); std::process::exit(2); }
    let (games, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let get = |k: &str, d: f32| a[8..].iter().find_map(|x| x.strip_prefix(k)).map_or(d, |x| x.parse().unwrap());
    let (take, drop, any) = (get("take=", 2.0) as usize, get("drop=", 0.08), a[8..].iter().any(|x| x == "any"));
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let next = AtomicUsize::new(0);
    let all = Mutex::new((vec![], 0usize, 0.0f64, 0usize, [0usize; 4])); // bytes, games, our score, positions, by turn 1, 2-3, 4-6, 7+
    let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| loop {
        let g = next.fetch_add(1, Ordering::SeqCst);
        if g >= games { break; }
        let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let us = g % 2;
        let mut m = Mg::new(&a[1], r.next_u64());
        let mut s = Sal::new(&a[2], r.next_u64());
        let mut b = Battle::new([&teams[x].1, &teams[y].1]);
        let picks = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
        let mut gr = Xoshiro::new(r.next_u64());
        b.team_preview(&mut Ctx::new(&mut gr), picks);
        let mut seen: Vec<(Battle, f32)> = vec![];
        let mut n = 0;
        while !b.ended && n < 300 {
            n += 1;
            let ours = m.choose(&b, us);
            let theirs = s.choose(&b, 1 - us);
            if b.request == RequestKind::Move && b.legal_choices(us, true).len() > 1 { if let Some(v) = m.last_value() { seen.push((b, v)) } }
            let ch = if us == 0 { [ours, theirs] } else { [theirs, ours] };
            m.observe(&b, us, theirs); s.observe(&b, 1 - us, ours);
            b.choose(&mut Ctx::new(&mut gr), ch);
        }
        if !b.ended { continue; }
        let score = match b.winner { Some(w) => (w as usize == us) as usize as f64, None => 0.5 };
        let mut keep: Vec<usize> = vec![];
        if any { for _ in 0..take.min(seen.len()) { let i = r.random(seen.len() as u32) as usize; if !keep.contains(&i) { keep.push(i) } } }
        else if score == 0.0 {
            let mut f: Vec<(f32, usize)> = (0..seen.len()).map(|i| (seen[i].1 - seen.get(i + 1).map_or(0.0, |x| x.1), i)).filter(|x| x.0 >= drop && seen[x.1].1 > 0.1 && seen[x.1].1 < 0.95).collect();
            f.sort_by(|p, q| q.0.total_cmp(&p.0));
            keep = f.iter().take(take).map(|x| x.1).collect();
        }
        let mut z = all.lock().unwrap();
        z.1 += 1; z.2 += score;
        for i in keep { starts::write(&seen[i].0, &mut z.0); z.3 += 1; let t = seen[i].0.turn; z.4[if t <= 1 { 0 } else if t <= 3 { 1 } else if t <= 6 { 2 } else { 3 }] += 1; }
    }); });
    let z = all.into_inner().unwrap();
    std::fs::write(&a[7], &z.0).unwrap();
    println!("{} games, ours {:.1}%, {} positions kept (turn 1, 2-3, 4-6, 7+: {:?}), {:.0} s", z.1, 100.0 * z.2 / z.1 as f64, z.3, z.4, t0.elapsed().as_secs_f64());
}
