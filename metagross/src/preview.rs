//! Team preview: which four to bring and which two to lead. Every plan against every plan is a 90 × 90 game on the
//! judge's value of the position once the leads are in; the cells the strategies lean on are then searched for real.
use crate::judge::*;
use crate::search::*;
use std::time::{Duration, Instant};
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;

/// Every (leads, back) of `n` Pokémon; the order inside a pair doesn't matter.
pub fn options(n: usize) -> Vec<TeamChoice> {
    let mut v = vec![];
    for a in 0..n { for b in a + 1..n { for c in 0..n { for d in c + 1..n { if c != a && c != b && d != a && d != b { v.push(TeamChoice([a as u8, b as u8, c as u8, d as u8])) } } } } }
    if v.is_empty() { let mut x = [0u8; 4]; for i in 0..4 { x[i] = i.min(n - 1) as u8 } v.push(TeamChoice(x)) }
    v
}
pub fn start(b: &Battle, picks: [TeamChoice; 2], seed: u64) -> Battle { let mut t = *b; t.team_preview(&mut Ctx::new(&mut Xoshiro::new(seed)), picks); t }

pub struct Picked { pub mix: Vec<(TeamChoice, f32)>, pub theirs: Vec<(TeamChoice, f32)>, pub value: f32, pub searched: usize }

/// Solves the preview for `me` over weighted worlds. `subset`: only this many random plans a side (self-play). `p`: the search of a cell.
/// `time`, when not zero, is a hard limit: the answer is back by then (give or take a row of the table), from what is there: fewer
/// worlds, fewer searched cells, at worst a first table whose unjudged rows count as the average of the judged ones.
pub fn preview(judge: &mut dyn Judge, worlds: &[(f32, Battle)], me: usize, time: Duration, p: &Params, subset: usize, seed: u64) -> Picked {
    preview_with(judge, worlds, me, time, p, subset, seed, None)
}

/// The n×k game `m` (side 0's value) when the other side plays `q` with chance `share` whatever we do and answers us with the rest.
fn leaned(m: &[f32], n: usize, k: usize, me: usize, q: &[f32], share: f32) -> Vec<f32> {
    let mut out = vec![0f32; n * k];
    if me == 0 { for i in 0..n { let r = &m[i * k..(i + 1) * k]; let f: f32 = r.iter().zip(q).map(|(a, b)| a * b).sum(); for j in 0..k { out[i * k + j] = (1.0 - share) * r[j] + share * f } } }
    else { for j in 0..k { let f: f32 = (0..n).map(|i| m[i * k + j] * q[i]).sum(); for i in 0..n { out[i * k + j] = (1.0 - share) * m[i * k + j] + share * f } } }
    out
}

/// `preview` against an opponent of whom something is known (`setmem.rs`): `lean` is a guess at its plan (over its
/// `options`, in their order) and the share of it that plays so whatever we do; the rest answers us as well as it can.
/// `theirs` of the result is then what we expect to meet: the mixture of the two.
pub fn preview_with(judge: &mut dyn Judge, worlds: &[(f32, Battle)], me: usize, time: Duration, p: &Params, subset: usize, seed: u64, lean: Option<(&[f32], f32)>) -> Picked {
    preview_known(judge, worlds, me, time, p, subset, seed, lean, None)
}

/// `preview_with`, and with `bonus` what our own earlier games between these two teams say of each of our plans (over our
/// `options`, in their order; `setmem::own_bonus`): it is added to the plan's value against everything they may do.
pub fn preview_known(judge: &mut dyn Judge, worlds: &[(f32, Battle)], me: usize, time: Duration, p: &Params, subset: usize, seed: u64, lean: Option<(&[f32], f32)>, bonus: Option<&[f32]>) -> Picked {
    let t0 = Instant::now();
    let mut r = Xoshiro::new(seed);
    let mut sub = |n: usize| { let mut o = options(n); if subset > 0 && o.len() > subset { for i in 0..subset { let j = i + r.random((o.len() - i) as u32) as usize; o.swap(i, j); } o.truncate(subset); } o };
    let a = [sub(worlds[0].1.sides[0].n as usize), sub(worlds[0].1.sides[1].n as usize)];
    let (n, k) = (a[0].len(), a[1].len());
    let mut m = vec![0f32; n * k];
    let s0 = r.next_u64();
    // every world costs a full table of first guesses: with little time, fewer worlds
    let mut used = 0.0;
    let hard = if time > Duration::ZERO { Some(t0 + time) } else { None };
    let late = |by: Duration| hard.map_or(false, |d| Instant::now() + by >= d);
    for (wi, (w, b)) in worlds.iter().enumerate() {
        if wi > 0 && time > Duration::ZERO && t0.elapsed().mul_f32((wi + 1) as f32 / wi as f32) > time / 2 { break; }
        // a row at a time, judged as one batch, with a look at the clock between rows
        let mut tab = vec![0f32; n * k];
        let mut rows = 0;
        for i in 0..n {
            if (wi > 0 || i > 0) && late(time / 20) { break; }
            let ts: Vec<Battle> = (0..k).map(|j| start(b, [a[0][i], a[1][j]], s0)).collect();
            tab[i * k..(i + 1) * k].copy_from_slice(&judge.values(&ts));
            rows += 1;
        }
        if rows < n {
            // out of time. A later world's unfinished table is dropped; the first one is all there is
            if wi > 0 { break; }
            let mean = tab[..rows * k].iter().sum::<f32>() / (rows * k) as f32;
            for x in tab[rows * k..].iter_mut() { *x = mean }
        }
        for (x, y) in m.iter_mut().zip(&tab) { *x += w * y }
        used += w;
        if rows < n { break; }
    }
    for x in m.iter_mut() { *x /= used }
    let mut reg = [vec![0f32; n], vec![0f32; k]];
    let mut mix = [vec![0f32; n], vec![0f32; k]];
    let lean = lean.filter(|l| subset == 0 && l.1 > 0.0 && l.0.len() == if me == 0 { k } else { n });
    // solved against the mixture; the other side's strategy then holds what we expect to meet
    let bonus = bonus.filter(|b| subset == 0 && b.len() == if me == 0 { n } else { k });
    let go = |m: &[f32], reg: &mut [Vec<f32>; 2], mix: &mut [Vec<f32>; 2], iters: usize| -> f32 {
        let with: Vec<f32>;
        let m = match bonus {
            Some(b) => { with = (0..n * k).map(|q| if me == 0 { (m[q] + b[q / k]).clamp(0.0, 1.0) } else { (m[q] - b[q % k]).clamp(0.0, 1.0) }).collect(); &with[..] }
            None => m,
        };
        match lean {
            Some((q, s)) => { let v = solve(&leaned(m, n, k, me, q, s), n, k, reg, mix, iters); for (x, y) in mix[1 - me].iter_mut().zip(q) { *x = (1.0 - s) * *x + s * y } v }
            None => solve(m, n, k, reg, mix, iters),
        }
    };
    let ts = Instant::now();
    let mut v = go(&m, &mut reg, &mut mix, 400);
    // room for the last solve (this one again) and for the one after a batch of searches: twice what this took
    let room = ts.elapsed() * 2 + Duration::from_micros(500);
    let raw = m.clone();
    let (mut sum, mut done) = (vec![0f32; n * k], vec![0u32; n * k]);
    let mut searched = 0;
    let wt: Vec<f32> = worlds.iter().map(|w| w.0).collect();
    while time > Duration::ZERO && !late(room) {
        // the cell that carries the most weight for the looks it has had
        let (mut bq, mut bw) = (0, -1.0);
        for i in 0..n { if mix[0][i] <= 0.0 { continue; } for j in 0..k { let q = i * k + j; let z = (mix[0][i] + 0.02) * (mix[1][j] + 0.02) / (1.0 + done[q] as f32 * 3.0); if z > bw { bw = z; bq = q } } }
        let (i, j) = (bq / k, bq % k);
        let w = &worlds[draw(&wt, &mut r)];
        let t = start(&w.1, [a[0][i], a[1][j]], r.next_u64());
        if t.ended { break; }
        // steps 0: a one-turn look (the cell's first turn as a game of its own, solved), many cells; else a search of that many steps, few cells
        let mut q = p.clone(); if q.steps == 0 { q.time = Duration::ZERO }
        let mut se = Search::new(judge, q, r.next_u64());
        se.deadline = hard.map(|d| d.checked_sub(room).unwrap_or(d));
        let f = se.run(&[(1.0, t)], 0, None);
        // a search the deadline cut before its table was judged says nothing
        if f.worlds == 0 { break; }
        sum[bq] += f.value; done[bq] += 1; searched += 1;
        // a search counts as much as the first guess
        m[bq] = (sum[bq] + p.pblend * raw[bq]) / (done[bq] as f32 + p.pblend);
        if searched % (if p.steps == 0 { 32 } else { 4 }) == 0 { for s in 0..2 { for x in reg[s].iter_mut() { *x *= 0.5 } } v = go(&m, &mut reg, &mut mix, 150); }
    }
    if searched > 0 { v = go(&m, &mut reg, &mut mix, 400) }
    let list = |s: usize| a[s].iter().copied().zip(mix[s].iter().copied()).collect::<Vec<_>>();
    Picked { mix: list(me), theirs: list(1 - me), value: if me == 0 { v } else { 1.0 - v }, searched }
}

pub fn take(mix: &[(TeamChoice, f32)], floor: f32, r: &mut Xoshiro) -> TeamChoice {
    let top = mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
    if floor >= 1.0 { return top.0; }
    let l: Vec<f32> = mix.iter().map(|x| if x.1 >= floor.min(top.1) { x.1 } else { 0.0 }).collect();
    mix[draw(&l, r)].0
}
