//! Team preview: the 90 × 90 game (which four, which two lead) on the network's value of the position right after the
//! leads come in, then the lines that matter again with real searches.
use crate::habit::Habit;
use crate::net::*;
use crate::past::Past;
use crate::search::*;
use std::time::Duration;
use vgc::clock::Instant;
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

/// Whether `net` judges all starts in a third of the time there is, going by one row of them (the best of three tries). A processor without matrix tiles can
/// be many times slower, and the wide network would leave no time to search.
pub fn quick(net: &Net, st: &mut Store, worlds: &[(f32, Battle)], time: Duration) -> bool {
    let b = &worlds[0].1; let (x, y) = (options(b.sides[0].n as usize), options(b.sides[1].n as usize));
    let row: Vec<Battle> = y.iter().map(|c| start(b, [x[0], *c], 1)).collect(); let row: Vec<&Battle> = row.iter().collect();
    net.values(&row, st);
    let t = (0..3).map(|_| { let t = Instant::now(); net.values(&row, st); t.elapsed() }).min().unwrap();
    t * (x.len() * worlds.len()) as u32 * 3 < time
}

/// How a search differs from the network's value of the same start, as standard deviations: what every start of this
/// pairing shares; one side's four, and its leads; their leads against ours, leads against four, four against four; the
/// start's own; and one search's noise. Fitted on 20,280 searches in 120 pairings of development teams (docs/LOG.md, v1.2).
pub const KERN: [f64; 8] = [0.016, 0.017, 0.018, 0.049, 0.022, 0.022, 0.030, 0.031];
/// What the searches made so far (row, column, how many, mean difference from the network) say about every start.
pub fn learn(a: &[Vec<TeamChoice>; 2], cells: &[(usize, usize, f64, f64)], kern: &[f64; 8]) -> Vec<f32> {
    let k = a[1].len(); let n = cells.len(); let n0 = a[0].len(); let v = kern.map(|x| x * x);
    if n == 0 { return vec![0.0; n0 * k]; }
    // how alike two plans are in their fours (0, a half, 1) and leads (0, a half, 1)
    let like = |x: &TeamChoice, y: &TeamChoice| (x.0.iter().filter(|i| y.0.contains(i)).count() as f64 / 2.0 - 1.0, x.0[..2].iter().filter(|i| y.0[..2].contains(i)).count() as f64 / 2.0);
    let one = |s: usize, at: &dyn Fn(&(usize, usize, f64, f64)) -> usize| -> Vec<(f64, f64)> { a[s].iter().flat_map(|x| cells.iter().map(|c| like(x, &a[s][at(c)])).collect::<Vec<_>>()).collect() };
    let (x, y) = (one(0, &|c| c.0), one(1, &|c| c.1));
    // between any start and the cell `c`
    let kf = |i: usize, j: usize, c: usize| { let ((f, l), (g, m)) = (x[i * n + c], y[j * n + c]); v[0] + v[1] * (f + g) + v[2] * (l + m) + v[3] * (l * m).powi(2) + v[4] * (f * m + l * g) + v[5] * f * g };
    let mut l = vec![vec![0f64; n]; n];
    for x in 0..n { for y in 0..=x { let (c, d) = (&cells[x], &cells[y]); let mut t = kf(c.0, c.1, y); if d.0 == c.0 && d.1 == c.1 { t += v[6] + v[7] / c.2 } let s: f64 = (0..y).map(|z| l[x][z] * l[y][z]).sum(); l[x][y] = if x == y { (t - s).max(1e-12).sqrt() } else { (t - s) / l[y][y] } } }
    let mut w: Vec<f64> = cells.iter().map(|c| c.3).collect();
    for x in 0..n { let s: f64 = (0..x).map(|z| l[x][z] * w[z]).sum(); w[x] = (w[x] - s) / l[x][x] }
    for x in (0..n).rev() { let s: f64 = (x + 1..n).map(|z| l[z][x] * w[z]).sum(); w[x] = (w[x] - s) / l[x][x] }
    let mut out = vec![0f32; n0 * k];
    for i in 0..n0 { for j in 0..k { out[i * k + j] = cells.iter().zip(&w).enumerate().map(|(q, (c, w))| w * (kf(i, j, q) + if (c.0, c.1) == (i, j) { v[6] } else { 0.0 })).sum::<f64>() as f32 } }
    out
}

/// Solves the preview for `me` over weighted worlds. `subset`: only this many random options a side (self-play).
/// `past`: what earlier games say of them and of our plans against them. `habit`: what people on the ladder pick.
/// `wide`: a slower, better judge, asked about the likeliest world alone; where it differs from `net` there it corrects all worlds. The searches are `net`'s.
pub fn preview(net: &Net, st: &mut Store, worlds: &[(f32, Battle)], me: usize, time: Duration, p: &Params, subset: usize, seed: u64, past: Option<&Past>, habit: Option<&Habit>, wide: Option<(&Net, &mut Store)>, look: Option<(f32, &Net, &mut Store)>) -> Picked {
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
    let top = (0..worlds.len()).max_by(|&a, &b| worlds[a].0.total_cmp(&worlds[b].0)).unwrap(); let mut own = vec![0f32; n[0] * k];
    for (q, (w, b)) in worlds.iter().enumerate() { for i in 0..n[0] { let row: Vec<Battle> = (0..k).map(|j| start(b, [a[0][i], a[1][j]], s0)).collect(); for (j, v) in net.values(&row.iter().collect::<Vec<_>>(), st).into_iter().enumerate() { g.m[i * k + j] += w / tot * v; if q == top { own[i * k + j] = v } } } if st.full() { *st = Store::new() } if t0.elapsed() > time { break; } }
    if let Some((net, st)) = wide {
        let b = &worlds[top].1;
        for i in 0..n[0] { let row: Vec<Battle> = (0..k).map(|j| start(b, [a[0][i], a[1][j]], s0)).collect(); for (j, v) in net.values(&row.iter().collect::<Vec<_>>(), st).into_iter().enumerate() { let q = i * k + j; g.m[q] = (g.m[q] + v - own[q]).clamp(0.0, 1.0) } }
        if st.full() { *st = Store::new() }
    }
    // `m`: win chance of side 0 as known so far. `g` is the game played on it: an opponent met before partly does what it
    // did then (a shift of each of our options' values), and our options carry their earlier results.
    let raw = g.m.clone();
    // `look`: a second opinion of every start by a network that learnt from ladder games; the searches correct the first only
    let eye: Option<(f32, Vec<f32>)> = look.map(|(share, n2, st2)| {
        let mut l = vec![0f32; n[0] * k]; let mut all = 0f32;
        for (w, b) in worlds { if all > 0.0 && t0.elapsed() * 2 > time { break; } for i in 0..n[0] { let row: Vec<Battle> = (0..k).map(|j| start(b, [a[0][i], a[1][j]], s0)).collect(); for (j, v) in n2.values(&row.iter().collect::<Vec<_>>(), st2).into_iter().enumerate() { l[i * k + j] += w * v } } all += w; if st2.full() { *st2 = Store::new() } }
        l.iter_mut().for_each(|x| *x /= all); (share, l)
    });
    let blend = |m: Vec<f32>| -> Vec<f32> { match &eye { Some((s, l)) => m.iter().zip(l).map(|(m, l)| (1.0 - s) * m + s * l).collect(), None => m } };
    let mut m = blend(raw.clone());
    if eye.is_some() { g.m.copy_from_slice(&m) }
    let trust = past.map_or(0.0, |x| x.trust(p.pgames, p.pmost)).max(if habit.is_some() { p.wont } else { 0.0 }); let bonus = past.map_or(vec![], |x| x.ours(&a[me]));
    let sign = if me == 0 { 1.0 } else { -1.0 };
    // what a strong player would do without being exact, from the game as it stands
    let loose = |g: &Game, m: &[f32]| -> (Vec<f32>, Vec<f32>) {
        let u: Vec<f32> = (0..n[1 - me]).map(|q| if me == 0 { -(0..n[0]).map(|i| g.mix[0][i] * m[i * k + q]).sum::<f32>() } else { (0..k).map(|j| g.mix[1][j] * m[q * k + j]).sum::<f32>() } / 0.05).collect();
        let mut q = u; softmax(&mut q);
        let guess = (0..q.len()).map(|j| 0.4 * g.mix[1 - me][j] + 0.5 * q[j] + 0.1 / q.len() as f32).collect(); (q, guess)
    };
    let mut v = solve(&mut g, 600);
    // what they will pick: people's habits given this game, or else that strong player; then what they did before
    let wont: Option<Vec<f32>> = habit.map(|h| {
        let foe = 1 - me; let vs = |w: &dyn Fn(usize) -> f32| -> Vec<f32> { (0..n[foe]).map(|q| if me == 0 { 1.0 - (0..n[0]).map(|i| w(i) * raw[i * k + q]).sum::<f32>() } else { (0..k).map(|j| w(j) * raw[q * k + j]).sum::<f32>() }).collect() };
        let (x, y) = (vs(&|i| g.mix[me][i]), vs(&|_| 1.0 / n[me] as f32)); h.odds(&worlds[0].1, foe, &a[foe], &g.mix[foe], [&x, &y])
    });
    let expect = |g: &Game, m: &[f32]| -> Vec<f32> { let b = wont.clone().unwrap_or_else(|| loose(g, m).1); match past.filter(|x| x.n > 0.0) { Some(x) => x.theirs(&a[1 - me], &b, p.pgames), None => b } };
    let play = |g: &mut Game, m: &[f32], iters: usize| -> f32 {
        let h = if trust > 0.0 { expect(g, m) } else { vec![] };
        g.m.copy_from_slice(m);
        if trust > 0.0 {
            for x in 0..n[me] { let at = |y: usize| if me == 0 { x * k + y } else { y * k + x }; let u: f32 = h.iter().enumerate().map(|(y, h)| h * m[at(y)]).sum(); for y in 0..h.len() { g.m[at(y)] = (1.0 - trust) * m[at(y)] + trust * u } }
        }
        if !bonus.is_empty() { for i in 0..n[0] { for j in 0..k { g.m[i * k + j] += sign * bonus[if me == 0 { i } else { j }] } } }
        solve(g, iters)
    };
    if trust > 0.0 || bonus.iter().any(|x| *x != 0.0) { v = play(&mut g, &m, 600) }
    let mut refined = 0;
    if time > Duration::from_millis(0) {
        // the likeliest pairs, by search, until the time is up
        let mut done = vec![0u32; n[0] * k]; let mut sum = vec![0f32; n[0] * k];
        while t0.elapsed() < time && (p.pn == 0 || refined < p.pn) {
            // the cell with the most weight per visit; half of the time off one side's mix
            let e = r.random(4);
            let mut seen = [g.mix[0].clone(), g.mix[1].clone()];
            if trust > 0.0 { let h = expect(&g, &m); for (x, h) in seen[1 - me].iter_mut().zip(h) { *x = (1.0 - trust) * *x + trust * h } }
            let wx = |i: usize| if e == 0 { 0.3 * seen[0][i] + 0.7 * near(&g, 0, i) } else { seen[0][i] };
            let wy = |j: usize| if e == 1 { 0.3 * seen[1][j] + 0.7 * near(&g, 1, j) } else { seen[1][j] };
            let (x, y): (Vec<f32>, Vec<f32>) = ((0..n[0]).map(wx).collect(), (0..k).map(wy).collect());
            let (mut bq, mut bw) = (0, -1.0);
            for i in 0..n[0] { if x[i] <= 0.0 { continue; } for j in 0..k { let q = i * k + j; let z = x[i] * y[j] / (1.0 + done[q] as f32 * 4.0); if z > bw { bw = z; bq = q } } }
            let (i, j) = (bq / k, bq % k);
            let w = &worlds[draw_w(worlds, &mut r)];
            let t = start(&w.1, [a[0][i], a[1][j]], r.next_u64());
            if t.ended { break; }
            let f = Search::new(net, st, p.clone(), r.next_u64()).run(&[(1.0, t)], 0, None);
            sum[bq] += f.value; done[bq] += 1; refined += 1;
            // a searched value replaces the network's; one search of one world counts as much as the network's guess
            if !p.learn { m[bq] = (sum[bq] + raw[bq]) / (done[bq] as f32 + 1.0) }
            if refined % 4 == 0 {
                if p.learn { let c: Vec<_> = (0..done.len()).filter(|&q| done[q] > 0).map(|q| (q / k, q % k, done[q] as f64, (sum[q] / done[q] as f32 - raw[q]) as f64)).collect(); m = learn(&a, &c, &KERN).iter().zip(&raw).map(|(d, r)| (r + d).clamp(0.0, 1.0)).collect(); m = blend(m) }
                for s in 0..2 { for q in g.reg[s].iter_mut() { *q *= 0.5 } } v = play(&mut g, &m, 200);
            }
        }
        v = if refined > 0 { play(&mut g, &m, 600) } else { v };
    }
    let (q, guess) = (loose(&g, &m).0, expect(&g, &m));
    let guess = a[1 - me].iter().copied().zip(guess).collect();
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

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn a_search_teaches_about_its_own_start_most_and_its_kin_some() {
        let o = options(6); let a = [o.clone(), o.clone()]; let k = o.len();
        let at = |x: [u8; 4]| o.iter().position(|c| c.0 == x).unwrap();
        let (i, j) = (at([0, 1, 2, 3]), at([2, 3, 4, 5]));
        let d = learn(&a, &[(i, j, 1.0, 0.1), (at([4, 5, 0, 1]), at([0, 1, 2, 3]), 1.0, 0.0)], &KERN);
        let kin = d[at([0, 1, 4, 5]) * k + at([2, 3, 0, 1])]; let far = d[at([4, 5, 2, 3]) * k + at([0, 1, 4, 5])];
        assert!(d[i * k + j] > 0.07 && d[i * k + j] < 0.1, "{}", d[i * k + j]); assert!(kin > 0.03 && kin < d[i * k + j], "{kin}"); assert!(far.abs() < 0.02, "{far}");
    }
}
