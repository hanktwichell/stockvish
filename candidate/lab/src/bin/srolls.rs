//! `srolls NET TEAMS OUT GAMES THREADS SEED REPS LATE`: as `pg rolls`, with Salamence's network and records: positions (every second game's opening, and LATE later ones of each: whole turns and replacements alike, since the search asks about both) and the share of
//! REPS quick games side 0 wins from there when the network plays both sides on by its own first guesses. For `train_judge.py --kind sal`.
use lab::sal::position;
use lab::*;
use salamence::net::*;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::Ctx;
use vgc::state::*;

/// Plays on from `b` with the network's first guesses, `wild` in a hundred choices at random; keeps every position on the way if asked. Side 0's result.
fn play(net: &Net, st: &mut Store, mut b: Battle, r: &mut Xoshiro, wild: u32, mut kept: Option<&mut Vec<Battle>>) -> f32 {
    let mut gr = Xoshiro::new(r.next_u64()); let mut k = 0;
    while !b.ended && k < 200 {
        k += 1;
        if let Some(v) = kept.as_mut() { v.push(b) }
        let l = [0, 1].map(|s| b.legal_choices(s, false));
        let mut c = [l[0][0], l[1][0]];
        if l[0].len() > 1 || l[1].len() > 1 {
            let z = net.see(&b, st);
            for s in 0..2 { if l[s].len() > 1 { c[s] = l[s][if wild > 0 && r.random(100) < wild { r.random(l[s].len() as u32) as usize } else { metagross::search::draw(&net.policy(&b, &z, st, s, &l[s]), r) }] } }
        }
        b.choose(&mut Ctx::new(&mut gr), c);
    }
    match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let net = Net::load(&a[1]).unwrap(); let teams = read_teams(&a[2]);
    let (games, threads, seed, reps, late): (usize, usize, u64, usize, usize) = (a[4].parse().unwrap(), a[5].parse().unwrap(), a[6].parse().unwrap(), a[7].parse().unwrap(), a[8].parse().unwrap());
    let out = Mutex::new(std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(&a[3]).unwrap()));
    let (next, tot) = (AtomicUsize::new(0), Mutex::new([0f64; 2])); let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (net, teams, out, next, tot) = (&net, &teams, &out, &next, &tot); sc.spawn(move || {
        let mut st = Store::new();
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst); if g >= games { break; }
            if st.full() { st = Store::new() }
            let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let b0 = Battle::new([&teams[x].1, &teams[y].1]);
            let q = [random_preview(6, &mut r), random_preview(6, &mut r)];
            let mut picks = q;
            // half the games: each side takes the best of eight random plans against a random one of the other side
            if g % 2 == 0 { for s in 0..2 { let mut best = -1.0; for _ in 0..8 {
                let c = random_preview(6, &mut r); let mut z = q; z[s] = c;
                let v = net.value(&metagross::preview::start(&b0, z, 1), &mut st); let v = if s == 0 { v } else { 1.0 - v };
                if v > best { best = v; picks[s] = c } } } }
            let start = metagross::preview::start(&b0, picks, r.next_u64());
            if start.ended || start.request != RequestKind::Move { continue; }
            let mut seen = vec![]; let wild = [0, 4, 10, 25][r.random(4) as usize];
            play(net, &mut st, start, &mut r, wild, Some(&mut seen)); seen.remove(0);
            let mut todo = if g % 4 < 2 { vec![(0u8, start)] } else { vec![] };
            for _ in 0..late { if seen.is_empty() { break; } let i = r.random(seen.len() as u32) as usize; let b = seen.swap_remove(i); todo.push((if b.request == RequestKind::Move { 1 } else { 2 }, b)); }
            let mut buf = vec![]; let (mut n, mut e) = (0.0, 0.0);
            for (kind, b) in todo {
                let y = (0..reps).map(|_| play(net, &mut st, b, &mut r, 0, None)).sum::<f32>() / reps as f32;
                let v = net.value(&b, &mut st);
                position(&b, kind, y, v, &mut buf); n += 1.0; e += ((y - v) as f64).powi(2);
            }
            out.lock().unwrap().write_all(&buf).unwrap();
            let mut t = tot.lock().unwrap(); t[0] += n; t[1] += e;
        }
    }); });
    let t = tot.into_inner().unwrap();
    println!("{} games, {} positions, {:.0} s, mean square distance of the network from the playouts {:.4}", games, t[0], t0.elapsed().as_secs_f64(), t[1] / t[0]);
}
