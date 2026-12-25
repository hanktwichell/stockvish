//! Self-play with search: `gen NET TEAMS OUT.rec GAMES THREADS SEED [key=value ...]`. Positions searched quickly teach the win
//! chance alone and go to OUT.rec.v, without their options. td: the share of what comes later (searches, then the result) in the target; `train.py --td` sets another.
//! Keys: steps, mine, theirs, inner, extra, widen, explore, eps (share of random moves), other=NET2 with oshare (share of
//! games in which one side plays NET2's bare policy, for variety), full (share of decisions searched in full; the rest get fsteps steps on menus of fmine and teach the value alone). Every decision is searched once with open sheets; both sides' mixes and the value are the targets.
use ditto::{enc::{EMPTY, N}, net::*, player, rec, search::*};
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::{choice::Choice, Ctx};
use vgc::state::*;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let get = |k: &str, d: f32| a.iter().skip(7).find_map(|x| x.strip_prefix(&format!("{k}="))).map_or(d, |x| x.parse().unwrap());
    let net = player::net(&a[1]); let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[2]).unwrap()).unwrap();
    let others: Vec<&'static Net> = a.iter().skip(7).filter_map(|x| x.strip_prefix("other=")).map(player::net).collect();
    let (games, threads, seed): (usize, usize, u64) = (a[4].parse().unwrap(), a[5].parse().unwrap(), a[6].parse().unwrap());
    let p = Params { mine: get("mine", 14.0) as usize, theirs: get("mine", 14.0) as usize, inner: get("inner", 5.0) as usize, steps: get("steps", 24.0) as usize, extra: get("extra", 2.0) as usize, widen: get("widen", 1.0), explore: get("explore", 0.5), time: Duration::from_secs(60), ..Default::default() };
    let full = get("full", 1.0); let q = Params { mine: get("fmine", 8.0) as usize, theirs: get("fmine", 8.0) as usize, steps: get("fsteps", 6.0) as usize, extra: 0, ..p.clone() };
    let (eps, oshare) = (get("eps", 0.04), get("oshare", 0.2));
    let file = |f: &str| std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(f).unwrap());
    let out = Mutex::new([file(&a[3]), file(&format!("{}.v", a[3]))]);
    let td = get("td", 0.75);
    let next = AtomicUsize::new(0); let t0 = Instant::now(); let sum = Mutex::new([0f64; 8]);
    std::thread::scope(|s| for th in 0..threads { let (out, next, sum, teams, p, q, others) = (&out, &next, &sum, &teams, &p, &q, &others); s.spawn(move || {
        let mut st = Store::new(); let mut so: Vec<Store> = others.iter().map(|_| Store::new()).collect(); let _ = th;
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst); if g >= games { break; }
            let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let mut b = Battle::new([&teams[x].1, &teams[y].1]);
            let mut gr = Xoshiro::new(r.next_u64());
            b.start_whole(&mut Ctx::new(&mut gr));
            let odd: Option<(usize, usize)> = (!others.is_empty() && r.next_f64() < oshare as f64).then(|| (r.random(2) as usize, r.random(others.len() as u32) as usize));
            let mut hist: Vec<(Battle, [Vec<(Choice, f32)>; 2], f32, bool)> = vec![];
            let mut n = 0;
            while !b.ended && n < 200 {
                n += 1;
                let l = [0, 1].map(|s| b.legal_choices(s, false));
                let mut ch = [l[0][0], l[1][0]];
                if l[0].len() * l[1].len() > 1 {
                    if st.full() { st = Store::new() }
                    let deep = r.next_f64() < full as f64;
                    let f = Search::new(net, &mut st, if deep { p } else { q }.clone(), r.next_u64()).run(&[(1.0, b)], 0, None);
                    let m = [f.mix, f.theirs.into_iter().next().unwrap()];
                    for s in 0..2 {
                        ch[s] = if r.next_f64() < eps as f64 { l[s][r.random(l[s].len() as u32) as usize] } else { take(&m[s], 0.0, &mut r) };
                        if let Some((side, o)) = odd { if side == s { let net = others[o]; if so[o].full() { so[o] = Store::new() } let z = net.see(&b, &mut so[o]); let q = net.policy(&b, &z, &so[o], s, &l[s]); let q: Vec<(Choice, f32)> = l[s].iter().copied().zip(q).collect(); ch[s] = take(&q, 0.0, &mut r); } }
                    }
                    hist.push((b, m, f.value, deep));
                }
                b.choose(&mut Ctx::new(&mut gr), ch);
            }
            if !b.ended { continue; }
            let y = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
            let mut buf = [vec![], vec![]]; let mut z = y; let mut e = [0f64; 8]; e[0] = 1.0; e[1] = b.turn as f64;
            for (k, (q, m, v, deep)) in hist.iter().enumerate().rev() {
                // the target: this position's searched value and the later ones of its game, each step counting `td` as much, then the result
                z = (1.0 - td) * v + td * z;
                let at = ditto::enc::places(q); let mut alive = [255u8; 2 * N];
                for s in 0..2 { for i in 0..N { if at[s][i] != EMPTY { alive[s * N + i] = b.sides[s].mons[at[s][i] as usize].alive() as u8 } } }
                rec::write(q, &rec::Target { mix: if *deep { [Some(&m[0]), Some(&m[1])] } else { [None, None] }, single: [[None; 2]; 2], value: z, raw: *v, step: k as u16, outcome: y, group: (seed as u32).wrapping_mul(97_003).wrapping_add(g as u32), turn: q.turn.min(255) as u8, weight: 1.0, alive }, &mut buf[!*deep as usize]).unwrap();
                e[2] += 1.0; e[3] += ((v - y) as f64).powi(2); if q.turn <= 1 { e[4] += 1.0; e[5] += ((v - y) as f64).powi(2) }
            }
            { let mut o = out.lock().unwrap(); for k in 0..2 { o[k].write_all(&buf[k]).unwrap() } }
            let mut t = sum.lock().unwrap(); for i in 0..8 { t[i] += e[i] }
            if t[0] as usize % 2000 == 0 { eprintln!("{} games, {:.1} a second", t[0], t[0] / t0.elapsed().as_secs_f64()) }
        }
    }); });
    for mut f in out.into_inner().unwrap() { f.flush().unwrap() }
    let t = sum.into_inner().unwrap();
    println!("{} games, {:.1} turns, {} records, {:.1} games a second; squared error of the searched value {:.4}, on turn 1 {:.4}", t[0], t[1] / t[0], t[2], t[0] / t0.elapsed().as_secs_f64(), t[3] / t[2], t[5] / t[4]);
}
