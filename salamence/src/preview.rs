//! Team preview: the 90 × 90 game (which four, which two lead) on the network's value of the position right after the
//! leads come in, then the lines that matter again with real searches.
use crate::net::*;
use crate::search::*;
use std::time::{Duration, Instant};
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::{choice::TeamChoice, Ctx};
use vgc::state::*;

/// Every (leads, back) of `n` Pokémon; order within a pair doesn't matter.
pub fn options(n: usize) -> Vec<TeamChoice> {
    let mut v = vec![];
    for a in 0..n { for b in a + 1..n { for c in 0..n { for d in c + 1..n { if c != a && c != b && d != a && d != b { v.push(TeamChoice([a as u8, b as u8, c as u8, d as u8])) } } } } }
    if v.is_empty() { let mut x = [0u8; 4]; for i in 0..4 { x[i] = i.min(n - 1) as u8 } v.push(TeamChoice(x)) }
    v
}
pub fn start(b: &Battle, picks: [TeamChoice; 2], seed: u64) -> Battle { let mut t = *b; let mut g = Xoshiro::new(seed); t.team_preview(&mut Ctx::new(&mut g), picks); t }

/// `guess`: how likely each of their options is if they pick much as a strong player would, without being exact.
pub struct Picked { pub guess: Vec<(TeamChoice, f32)>, pub mix: Vec<(TeamChoice, f32)>, pub theirs: Vec<(TeamChoice, f32)>, pub value: f32, pub refined: usize }

/// Solves the preview for `me` over weighted worlds. `subset`: only this many random options a side (self-play).
pub fn preview(net: &Net, st: &mut Store, worlds: &[(f32, Battle)], me: usize, time: Duration, p: &Params, subset: usize, seed: u64) -> Picked {
    let t0 = Instant::now();
    let mut r = Xoshiro::new(seed);
    let mut sub = |n: usize| { let mut o = options(n); if subset > 0 && o.len() > subset { for i in 0..subset { let j = i + r.random((o.len() - i) as u32) as usize; o.swap(i, j); } o.truncate(subset); } o };
    let a = [sub(worlds[0].1.sides[0].n as usize), sub(worlds[0].1.sides[1].n as usize)];
    let n = [a[0].len(), a[1].len()];
    let tot: f32 = worlds.iter().map(|w| w.0).sum();
    let mut g = Game::new(n);
    let k = n[1];
    // the net's value of every start; one chance sample per world (only entry effects are random here)
    let s0 = r.next_u64();
    for (w, b) in worlds { for i in 0..n[0] { let row: Vec<Battle> = (0..k).map(|j| start(b, [a[0][i], a[1][j]], s0)).collect(); for (j, v) in net.values(&row.iter().collect::<Vec<_>>(), st).into_iter().enumerate() { g.m[i * k + j] += w / tot * v } } if st.full() { *st = Store::new() } if t0.elapsed() > time { break; } }
    let mut v = solve(&mut g, 600);
    let mut refined = 0;
    if time > Duration::from_millis(0) {
        // the likeliest pairs, by search, until the time is up
        let mut done = vec![0u32; n[0] * k]; let raw = g.m.clone(); let mut sum = vec![0f32; n[0] * k];
        let mut shift = 0f32; let mut cnt = 0f32;
        while t0.elapsed() < time {
            // the cell with the most weight per visit; half of the time off one side's mix
            let e = r.random(4);
            let wx = |i: usize| if e == 0 { 0.3 * g.mix[0][i] + 0.7 * near(&g, 0, i) } else { g.mix[0][i] };
            let wy = |j: usize| if e == 1 { 0.3 * g.mix[1][j] + 0.7 * near(&g, 1, j) } else { g.mix[1][j] };
            let (x, y): (Vec<f32>, Vec<f32>) = ((0..n[0]).map(wx).collect(), (0..k).map(wy).collect());
            let (mut bq, mut bw) = (0, -1.0);
            for i in 0..n[0] { if x[i] <= 0.0 { continue; } for j in 0..k { let q = i * k + j; let z = x[i] * y[j] / (1.0 + done[q] as f32 * 4.0); if z > bw { bw = z; bq = q } } }
            let (i, j) = (bq / k, bq % k);
            let w = &worlds[draw_w(worlds, &mut r)];
            let t = start(&w.1, [a[0][i], a[1][j]], r.next_u64());
            if t.ended { break; }
            let f = Search::new(net, st, p.clone(), r.next_u64()).run(&[(1.0, t)], 0, None);
            sum[bq] += f.value; done[bq] += 1; refined += 1;
            shift += f.value - raw[bq]; cnt += 1.0;
            // a searched value replaces the network's; one search of one world counts as much as the network's guess
            let c = done[bq] as f32; let _ = (shift, cnt);
            g.m[bq] = (sum[bq] + raw[bq]) / (c + 1.0);
            if refined % 4 == 0 { for s in 0..2 { for q in g.reg[s].iter_mut() { *q *= 0.5 } } v = solve(&mut g, 200); }
        }
        v = if refined > 0 { solve(&mut g, 600) } else { v };
    }
    let u: Vec<f32> = (0..n[1 - me]).map(|q| if me == 0 { -(0..n[0]).map(|i| g.mix[0][i] * g.m[i * k + q]).sum::<f32>() } else { (0..k).map(|j| g.mix[1][j] * g.m[q * k + j]).sum::<f32>() } / 0.05).collect();
    let mut q = u; softmax(&mut q);
    let guess = a[1 - me].iter().enumerate().map(|(j, c)| (*c, 0.4 * g.mix[1 - me][j] + 0.5 * q[j] + 0.1 / q.len() as f32)).collect();
    // answer an opponent who is partly inexact rather than exactly at the game's solution
    if p.plean > 0.0 {
        let z: Vec<f32> = (0..n[1 - me]).map(|j| (1.0 - p.plean) * g.mix[1 - me][j] + p.plean * q[j]).collect();
        let u = |i: usize| if me == 0 { (0..k).map(|j| z[j] * g.m[i * k + j]).sum::<f32>() } else { -(0..n[0]).map(|j| z[j] * g.m[j * k + i]).sum::<f32>() };
        let best = (0..n[me]).max_by(|&a, &b| u(a).total_cmp(&u(b))).unwrap();
        g.mix[me] = (0..n[me]).map(|i| (i == best) as u8 as f32).collect();
    }
    let list = |s: usize| a[s].iter().copied().zip(g.mix[s].iter().copied()).collect::<Vec<_>>();
    Picked { guess, mix: list(me), theirs: list(1 - me), value: if me == 0 { v } else { 1.0 - v }, refined }
}
fn draw_w(w: &[(f32, Battle)], r: &mut Xoshiro) -> usize { let mut u = r.next_f64() as f32 * w.iter().map(|x| x.0).sum::<f32>(); for (i, x) in w.iter().enumerate() { u -= x.0; if u < 0.0 { return i; } } 0 }
/// How close an option is to a best answer to the other side's mix: 1 at the best, 0 from 5 points below it.
fn near(g: &Game, s: usize, i: usize) -> f32 {
    let k = g.n[1];
    let u = |i: usize| if s == 0 { (0..k).map(|j| g.m[i * k + j] * g.mix[1][j]).sum::<f32>() } else { -(0..g.n[0]).map(|j| g.m[j * k + i] * g.mix[0][j]).sum::<f32>() };
    let v: f32 = (0..g.n[s]).map(|q| g.mix[s][q] * u(q)).sum();
    (1.0 + (u(i) - v) / 0.05).clamp(0.0, 1.0) * 0.1
}
pub fn take(mix: &[(TeamChoice, f32)], floor: f32, r: &mut Xoshiro) -> TeamChoice {
    let top = mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
    if floor >= 1.0 { return top.0; }
    let f = floor.min(top.1);
    let tot: f32 = mix.iter().filter(|x| x.1 >= f).map(|x| x.1).sum();
    let mut u = r.next_f64() as f32 * tot;
    for x in mix { if x.1 >= f { u -= x.1; if u < 0.0 { return x.0; } } }
    top.0
}
