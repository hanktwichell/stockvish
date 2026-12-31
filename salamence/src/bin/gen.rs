//! Self-play with search: `gen NET TEAMS OUT.rec GAMES THREADS SEED [key=value ...]`.
//! Keys: steps, mine, theirs, inner, extra, widen, explore, eps (share of random moves), other=NET2 with oshare (share of
//! games in which one side plays NET2's bare policy, for variety), psub (preview options a side), keep (games kept out of
//! every...), full (share of decisions searched in full; the rest get fsteps steps on menus of fmine and teach the value alone, in
//! OUT.rec.val, five times smaller a record), more=FILE:SHARE (each side's team is from that file instead with that share; may be given twice), odd (percent of
//! picks at preview drawn blindly), td (the value target: this search's value and the later ones of the game, each step counting this much less, then the result). Every decision is searched once with open sheets; both sides' mixes and the value are the targets.
use salamence::{net::*, player, preview, rec, search::*};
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
    let (eps, oshare, psub) = (get("eps", 0.04), get("oshare", 0.2), get("psub", 24.0) as usize);
    let more: Vec<(Vec<_>, f64)> = a.iter().skip(7).filter_map(|x| x.strip_prefix("more=")).map(|x| { let (f, s) = x.rsplit_once(':').expect("more=FILE:SHARE"); (vgc::team::parse_team_file(&std::fs::read_to_string(f).unwrap()).unwrap(), s.parse().unwrap()) }).collect();
    let (blind, td) = (get("odd", 15.0) as u32, get("td", 0.75));
    let file = |x: &str| std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(format!("{}{x}", a[3])).unwrap());
    let out = Mutex::new([file(""), file(".val")]);
    let next = AtomicUsize::new(0); let t0 = Instant::now(); let sum = Mutex::new([0f64; 8]);
    std::thread::scope(|s| for th in 0..threads { let (out, next, sum, teams, p, q, others, more) = (&out, &next, &sum, &teams, &p, &q, &others, &more); s.spawn(move || {
        let mut st = Store::new(); let mut so: Vec<Store> = others.iter().map(|_| Store::new()).collect(); let _ = th;
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst); if g >= games { break; }
            let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
            let ts = [0, 1].map(|_| { let mut z = r.next_f64(); let mut l = teams; for (m, s) in more { if z < *s { l = m; break } z -= s } &l[r.random(l.len() as u32) as usize].1 });
            let b0 = Battle::new([ts[0], ts[1]]);
            let f = preview::preview(net, &mut st, &[(1.0, b0)], 0, Duration::ZERO, p, psub, r.next_u64(), None, None, None, None);
            let mut pick = |m: &[(vgc::sim::choice::TeamChoice, f32)]| if r.random(100) < blind { m[r.random(m.len() as u32) as usize].0 } else { preview::take(m, 0.0, &mut r) };
            let picks = [pick(&f.mix), pick(&f.theirs)];
            let mut b = preview::start(&b0, picks, r.next_u64());
            let mut gr = Xoshiro::new(r.next_u64());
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
            let mut goal: Vec<f32> = hist.iter().map(|x| x.2).collect(); let mut z = y; for v in goal.iter_mut().rev() { z = (1.0 - td) * *v + td * z; *v = z }
            let mut buf = [vec![], vec![]]; let mut e = [0f64; 8]; e[0] = 1.0; e[1] = b.turn as f64;
            for ((q, m, v, deep), goal) in hist.iter().zip(&goal) {
                let at = salamence::enc::places(q); let mut alive = [255u8; 8];
                for s in 0..2 { for i in 0..4 { if at[s][i] != salamence::enc::EMPTY { alive[s * 4 + i] = b.sides[s].mons[at[s][i] as usize].alive() as u8 } } }
                let t = rec::Target { mix: if *deep { [Some(&m[0]), Some(&m[1])] } else { [None, None] }, single: [[None; 2]; 2], value: *goal, outcome: y, group: (seed as u32).wrapping_mul(97_003).wrapping_add(g as u32), turn: q.turn.min(255) as u8, weight: 1.0, alive };
                if *deep { rec::write(q, &t, &mut buf[0]).unwrap(); } else { rec::write_lite(q, &t, &mut buf[1]).unwrap() }
                e[2] += 1.0; e[3] += ((v - y) as f64).powi(2); if q.turn <= 1 { e[4] += 1.0; e[5] += ((v - y) as f64).powi(2) }
            }
            { let mut o = out.lock().unwrap(); for i in 0..2 { o[i].write_all(&buf[i]).unwrap() } }
            let mut t = sum.lock().unwrap(); for i in 0..8 { t[i] += e[i] }
            if t[0] as usize % 2000 == 0 { eprintln!("{} games, {:.1} a second", t[0], t[0] / t0.elapsed().as_secs_f64()) }
        }
    }); });
    for mut o in out.into_inner().unwrap() { o.flush().unwrap() }
    let t = sum.into_inner().unwrap();
    println!("{} games, {:.1} turns, {} records, {:.1} games a second; squared error of the searched value {:.4}, on turn 1 {:.4}", t[0], t[1] / t[0], t[2], t[0] / t0.elapsed().as_secs_f64(), t[3] / t[2], t[5] / t[4]);
}
