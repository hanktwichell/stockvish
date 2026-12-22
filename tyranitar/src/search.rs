//! The player: a tree of matrix games, grown where good play goes.
//!
//! Every node is a position with both sides' joint actions and a payoff matrix. A new node fills its matrix one turn ahead
//! with middle rolls and is worth what that game is worth. Then, until time is up, the search walks down from the root
//! along the actions both sides' current mixes favour, rolls real dice for a turn, adds the position it reaches as a new
//! node, and solves the games again on the way back. Lines that matter end up several turns deep.
use crate::battle::*;
use crate::pilot::*;
use crate::rng::Rng;
use std::time::{Duration, Instant};

pub trait Judge { fn value(&self, b: &Battle, c: &Chart) -> f32; }
impl<T: Judge + ?Sized> Judge for Box<T> { fn value(&self, b: &Battle, c: &Chart) -> f32 { (**self).value(b, c) } }
/// The fitted linear evaluation
pub struct Linear;
impl Judge for Linear { fn value(&self, b: &Battle, c: &Chart) -> f32 { eval(b, c, &WEIGHTS) } }

#[derive(Clone, Copy, Debug)]
pub struct Limits { pub time: Duration, pub nodes: usize, /// actions a side in the root's game
    pub root: usize, /// single actions per Pokémon and joint actions a side in the games below
    pub one: usize, pub joint: usize, /// how much the static value of a cell counts against one position reached through it
    pub trust: f32, /// how fast a cell gets new rolls instead of a deeper look at old ones
    pub widen: f32, pub explore: f32 }
pub const LIMITS: Limits = Limits { time: Duration::from_millis(2000), nodes: usize::MAX, root: 24, one: 5, joint: 8, trust: 0.5, widen: 0.6, explore: 0.1 };

struct Node { b: Battle, js: [Vec<Joint>; 2], fixed: Vec<f32>, val: Vec<f32>, n: Vec<u32>, kids: Vec<Vec<u32>>, p: [Vec<f32>; 2], v: f32, visits: u32, since: u32 }

/// Regret matching+ with linear averaging on a zero-sum matrix of side 0's win chances: both mixes and the value
pub fn nash(a: &[f32], n: usize, m: usize, iters: usize) -> ([Vec<f32>; 2], f32) {
    if n == 1 && m == 1 { return ([vec![1.0], vec![1.0]], a[0]); }
    let (mut rx, mut ry, mut sx, mut sy) = (vec![0.0f32; n], vec![0.0f32; m], vec![0.0f32; n], vec![0.0f32; m]);
    let (mut px, mut py) = (vec![1.0 / n as f32; n], vec![1.0 / m as f32; m]); let (mut vx, mut vy) = (vec![0.0f32; n], vec![0.0f32; m]);
    let norm = |r: &[f32], o: &mut [f32]| { let t: f32 = r.iter().sum(); if t > 1e-12 { for (o, x) in o.iter_mut().zip(r) { *o = x / t; } } else { let u = 1.0 / r.len() as f32; o.iter_mut().for_each(|o| *o = u); } };
    for k in 1..=iters {
        // side 0 answers side 1's last mix, then side 1 answers the new one
        for i in 0..n { vx[i] = a[i * m..i * m + m].iter().zip(&py).map(|(x, y)| x * y).sum(); }
        let e: f32 = vx.iter().zip(&px).map(|(x, y)| x * y).sum(); for i in 0..n { rx[i] = (rx[i] + vx[i] - e).max(0.0); } norm(&rx, &mut px);
        vy.iter_mut().for_each(|x| *x = 0.0); for i in 0..n { let w = px[i]; if w > 0.0 { for (y, x) in vy.iter_mut().zip(&a[i * m..i * m + m]) { *y += w * x; } } }
        let e: f32 = vy.iter().zip(&py).map(|(x, y)| x * y).sum(); for j in 0..m { ry[j] = (ry[j] + e - vy[j]).max(0.0); } norm(&ry, &mut py);
        let w = k as f32; for i in 0..n { sx[i] += w * px[i]; } for j in 0..m { sy[j] += w * py[j]; }
    }
    let t = (iters * (iters + 1) / 2) as f32; sx.iter_mut().for_each(|x| *x /= t); sy.iter_mut().for_each(|x| *x /= t);
    let mut v = 0.0; for i in 0..n { v += sx[i] * a[i * m..i * m + m].iter().zip(&sy).map(|(x, y)| x * y).sum::<f32>(); }
    ([sx, sy], v)
}

pub struct Search<'a, J: Judge> { judge: &'a J, c: &'a Chart, lim: Limits, nodes: Vec<Node>, r: Rng, pub sims: u64, deepest: u32, lean: Option<Lean>, q: Vec<f32> }
/// What `side` is expected to do, and how much to count on it: that share of the time it does that, else its best against us
#[derive(Clone)] pub struct Lean { pub side: usize, pub mix: Vec<(Joint, f32)>, pub trust: f32 }
/// What a search found: both sides' actions with their shares, the value, and how far it looked
pub struct Found { pub mix: [Vec<(Joint, f32)>; 2], pub value: f32, pub nodes: usize, pub sims: u64, pub depth: u32, pub mean_depth: f32 }

impl<'a, J: Judge> Search<'a, J> {
    pub fn new(judge: &'a J, c: &'a Chart, lim: Limits, seed: u64) -> Self { Search { judge, c, lim, nodes: vec![], r: Rng::new(seed), sims: 0, deepest: 0, lean: None, q: vec![] } }
    pub fn leaning(mut self, l: Option<Lean>) -> Self { self.lean = l.filter(|l| l.trust > 0.0 && !l.mix.is_empty()); self }
    /// The first game's solution, with the expected play mixed into the other side's
    fn settle(&self, a: &[f32], n: usize, m: usize, iters: usize) -> ([Vec<f32>; 2], f32) {
        let Some(l) = &self.lean else { return nash(a, n, m, iters) }; let (t, q) = (l.trust, &self.q); let mut z = a.to_vec();
        if l.side == 1 { for i in 0..n { let e: f32 = (0..m).map(|k| a[i * m + k] * q[k]).sum(); for k in 0..m { z[i * m + k] = (1.0 - t) * a[i * m + k] + t * e; } } } else { for k in 0..m { let e: f32 = (0..n).map(|i| a[i * m + k] * q[i]).sum(); for i in 0..n { z[i * m + k] = (1.0 - t) * a[i * m + k] + t * e; } } }
        let (mut p, v) = nash(&z, n, m, iters); for (x, q) in p[l.side].iter_mut().zip(q) { *x = (1.0 - t) * *x + t * q; } (p, v)
    }
    fn expect(&mut self, j: &[Vec<(Joint, f32)>; 2]) { if let Some(l) = &self.lean { let q: Vec<f32> = j[l.side].iter().map(|x| l.mix.iter().find(|y| y.0 == x.0).map_or(0.0, |y| y.1)).collect(); let t: f32 = q.iter().sum(); self.q = q.iter().map(|x| if t > 0.0 { x / t } else { 1.0 / q.len() as f32 }).collect(); } }
    fn ahead(&mut self, b: &Battle, x: &Joint, y: &Joint) -> f32 { let mut g = *b; g.dice = Dice::Fixed(0.5); g.play_turn([x[0], x[1], y[0], y[1]], &mut Bench(self.c)); self.sims += 1; self.score(&g) }
    fn score(&self, g: &Battle) -> f32 { if g.over() { if g.winner == 0 { 1.0 } else if g.winner == 1 { 0.0 } else { 0.5 } } else { self.judge.value(g, self.c) } }
    /// A side's `keep` best joint actions: by the value against the other side's likeliest action and its best answers
    fn narrow(&mut self, b: &Battle, j: &mut [Vec<(Joint, f32)>; 2], keep: usize) {
        if j[0].len() <= keep && j[1].len() <= keep { return; }
        let top = |v: &Vec<(Joint, f32)>| v.iter().max_by(|x, y| x.1.total_cmp(&y.1)).unwrap().0;
        let mut foe = [vec![top(&j[0])], vec![top(&j[1])]]; let mut sum = [vec![0.0f32; j[0].len()], vec![0.0f32; j[1].len()]];
        for round in 0..2 {
            let mut add: [Option<Joint>; 2] = [None, None];
            for s in 0..2 {
                let Some(f) = foe[1 - s].get(round).copied() else { continue };
                for k in 0..j[s].len() { let e = j[s][k].0; sum[s][k] += if s == 0 { self.ahead(b, &e, &f) } else { 1.0 - self.ahead(b, &f, &e) }; }
                let mut o: Vec<usize> = (0..j[s].len()).collect(); o.sort_by(|&x, &y| (sum[s][y] + 0.02 * j[s][y].1).total_cmp(&(sum[s][x] + 0.02 * j[s][x].1))); add[s] = o.iter().map(|&k| j[s][k].0).find(|x| !foe[s].contains(x));
            }
            for s in 0..2 { if let Some(x) = add[s] { foe[s].push(x); } }
        }
        for s in 0..2 { if j[s].len() > keep { let mut o: Vec<usize> = (0..j[s].len()).collect(); let sc = |k: usize| sum[s][k] / 2.0 + 0.02 * j[s][k].1; o.sort_by(|&x, &y| sc(y).total_cmp(&sc(x))); o.truncate(keep); j[s] = o.into_iter().map(|k| j[s][k]).collect(); } }
    }
    fn grow(&mut self, b: Battle, root: bool) -> u32 {
        let id = self.nodes.len() as u32;
        if b.over() || b.turn >= MAX_TURNS { let v = self.score(&b); self.nodes.push(Node { b, js: [vec![], vec![]], fixed: vec![], val: vec![], n: vec![], kids: vec![], p: [vec![], vec![]], v, visits: 0, since: 0 }); return id; }
        let mut j: [Vec<(Joint, f32)>; 2] = [vec![], vec![]]; for s in 0..2 { joints(&b, s, if root { 14 } else { self.lim.one }, &mut j[s]); }
        self.narrow(&b, &mut j, if root { 2 * self.lim.root } else { self.lim.joint });
        if root { if let Some(l) = &self.lean { let mut o: Vec<&(Joint, f32)> = l.mix.iter().collect(); o.sort_by(|x, y| y.1.total_cmp(&x.1)); for x in o.iter().take(12) { if !j[l.side].iter().any(|y| y.0 == x.0) { j[l.side].push((x.0, 0.0)); } } } self.expect(&j); }
        let (mut n, mut m) = (j[0].len(), j[1].len()); let mut a = vec![0.0f32; n * m];
        for x in 0..n { for y in 0..m { a[x * m + y] = self.ahead(&b, &j[0][x].0, &j[1][y].0); } }
        let mut sol = if root { self.settle(&a, n, m, 400) } else { nash(&a, n, m, 60) };
        if root && (n > self.lim.root || m > self.lim.root) {
            // the whole first game was solved; go on with the actions that do best against the other side's mix
            let vx: Vec<f32> = (0..n).map(|i| (0..m).map(|k| a[i * m + k] * sol.0[1][k]).sum::<f32>() + sol.0[0][i]).collect(); let vy: Vec<f32> = (0..m).map(|k| -(0..n).map(|i| a[i * m + k] * sol.0[0][i]).sum::<f32>() + sol.0[1][k]).collect();
            let best = |v: &[f32], k: usize| { let mut o: Vec<usize> = (0..v.len()).collect(); o.sort_by(|&x, &y| v[y].total_cmp(&v[x])); o.truncate(k); o };
            let (ix, iy) = (best(&vx, self.lim.root), best(&vy, self.lim.root)); let b2: Vec<f32> = ix.iter().flat_map(|&i| iy.iter().map(move |&k| (i, k))).map(|(i, k)| a[i * m + k]).collect();
            j = [ix.iter().map(|&i| j[0][i]).collect(), iy.iter().map(|&k| j[1][k]).collect()]; a = b2; n = ix.len(); m = iy.len(); self.expect(&j); sol = self.settle(&a, n, m, 400);
        }
        let js = [0, 1].map(|s| j[s].iter().map(|x| x.0).collect());
        self.nodes.push(Node { b, js, fixed: a.clone(), val: a, n: vec![0; n * m], kids: vec![vec![]; n * m], p: sol.0, v: sol.1, visits: 0, since: 0 }); id
    }
    /// One walk from `id` down to a new node and back
    fn walk(&mut self, id: u32, depth: u32) -> u32 {
        let id = id as usize; self.nodes[id].visits += 1; if self.nodes[id].val.is_empty() { return depth; }
        // the cell most in need of a look: likely under both mixes, or a good answer to the other's, and little visited
        let (n, m) = (self.nodes[id].js[0].len(), self.nodes[id].js[1].len()); let e = self.lim.explore;
        let k = { let x = &self.nodes[id];
            let near = |s: usize| -> Vec<f32> { let (len, sg) = if s == 0 { (n, 1.0) } else { (m, -1.0) };
                let v: Vec<f32> = (0..len).map(|i| sg * if s == 0 { (0..m).map(|k| x.val[i * m + k] * x.p[1][k]).sum::<f32>() } else { (0..n).map(|k| x.val[k * m + i] * x.p[0][k]).sum::<f32>() }).collect();
                let top = v.iter().cloned().fold(f32::MIN, f32::max); let w: Vec<f32> = v.iter().map(|v| ((v - top) / 0.02).exp()).collect(); let t: f32 = w.iter().sum(); w.iter().zip(&x.p[s]).map(|(w, p)| (1.0 - e) * p + e * w / t).collect() };
            let (px, py) = (near(0), near(1)); let (mut bk, mut bv) = (0, -1.0); for i in 0..n { for j in 0..m { let k = i * m + j; let w = px[i] * py[j] / (1.0 + x.n[k] as f32); if w > bv { bv = w; bk = k; } } } bk };
        let (seen, had) = (self.nodes[id].n[k], self.nodes[id].kids[k].len()); self.nodes[id].n[k] += 1;
        let d = if had == 0 || (had as f32) < 1.0 + self.lim.widen * (seen as f32).powf(0.6) {
            let x = &self.nodes[id]; let (a, c) = (x.js[0][k / m], x.js[1][k % m]); let mut g = x.b; g.dice = Dice::Keyed(self.r.next()); g.play_turn([a[0], a[1], c[0], c[1]], &mut Sends { judge: self.judge, c: self.c }); self.sims += 1;
            let kid = self.grow(g, false); self.nodes[id].kids[k].push(kid); depth + 1
        } else { let kid = *self.nodes[id].kids[k].iter().min_by_key(|&&q| self.nodes[q as usize].visits).unwrap(); self.walk(kid, depth + 1) };
        let s: f32 = self.nodes[id].kids[k].iter().map(|&q| self.nodes[q as usize].v).sum(); let h = self.nodes[id].kids[k].len() as f32; let t = self.lim.trust;
        let x = &mut self.nodes[id]; x.val[k] = (t * x.fixed[k] + s) / (t + h); x.since += 1;
        if depth > 0 || x.since >= 6 { x.since = 0; let x = &self.nodes[id]; let (p, v) = if depth == 0 { self.settle(&x.val, n, m, 150) } else { nash(&x.val, n, m, 40) }; let x = &mut self.nodes[id]; x.p = p; x.v = v; }
        d
    }
    pub fn run(mut self, b: &Battle) -> Found {
        let t0 = Instant::now(); let mut g = *b; g.dice = Dice::Fixed(0.5); self.grow(g, true); let mut total = 0u64; let mut walks = 0u64;
        if self.nodes[0].val.len() > 1 { while self.nodes.len() < self.lim.nodes && t0.elapsed() < self.lim.time { let d = self.walk(0, 0); walks += 1; total += d as u64; self.deepest = self.deepest.max(d); if walks > 2 * self.lim.nodes as u64 { break; } } }
        let x = &self.nodes[0]; let (n, m) = (x.js[0].len(), x.js[1].len()); let (p, value) = if n > 0 { self.settle(&x.val, n, m, 1000) } else { (x.p.clone(), x.v) };
        let mix = [0, 1].map(|s| { let top = p[s].iter().cloned().fold(0.0, f32::max); let v: Vec<(Joint, f32)> = x.js[s].iter().zip(&p[s]).filter(|(_, &w)| w >= 0.1 * top).map(|(j, &w)| (*j, w)).collect(); let t: f32 = v.iter().map(|x| x.1).sum(); v.into_iter().map(|(j, w)| (j, w / t)).collect() });
        Found { mix, value, nodes: self.nodes.len(), sims: self.sims, depth: self.deepest + 1, mean_depth: 1.0 + total as f32 / walks.max(1) as f32 }
    }
}
/// An action from a mix
pub fn draw(mix: &[(Joint, f32)], r: &mut Rng) -> Joint { let mut x = r.f() as f32; for (j, w) in mix { x -= w; if x < 0.0 { return *j; } } mix.last().unwrap().0 }
/// Sends in whoever leaves the better position, by the evaluation
pub struct Sends<'a, J: Judge> { pub judge: &'a J, pub c: &'a Chart }
impl<J: Judge> Replacer for Sends<'_, J> {
    fn replace(&mut self, b: &Battle, p: usize) -> u8 {
        let s = side(p); let mut it = b.bench(s); let Some(first) = it.next() else { return NONE }; let Some(second) = it.next() else { return first }; let sg = if s == 0 { 1.0 } else { -1.0 };
        let mut v = [first, second].map(|i| { let mut g = *b; g.sides[s].act[p & 1] = i; (sg * self.judge.value(&g, self.c), i) }); v.sort_by(|a, b| b.0.total_cmp(&a.0)); v[0].1
    }
}
/// Whom `me` sends into the slots in `open` (both sides choose at once): every pair of answers searched for a share of the time
pub fn replace<J: Judge>(judge: &J, c: &Chart, b: &Battle, open: [bool; 4], me: usize, lim: Limits, seed: u64) -> [u8; 2] {
    let opts = |s: usize| -> Vec<[u8; 2]> { let v: Vec<u8> = b.bench(s).collect(); match (open[s * 2], open[s * 2 + 1]) {
        (false, false) => vec![[NONE; 2]], (true, true) if v.len() > 1 => vec![[v[0], v[1]], [v[1], v[0]]], _ if v.is_empty() => vec![[NONE; 2]], (true, _) => v.iter().map(|&i| [i, NONE]).collect(), _ => v.iter().map(|&i| [NONE, i]).collect() } };
    let o = [opts(0), opts(1)]; if o[me].len() == 1 { return o[me][0]; } let (n, m) = (o[0].len(), o[1].len()); let l = Limits { time: lim.time / (n * m) as u32, root: 12, ..lim };
    let mut a = vec![]; for x in &o[0] { for y in &o[1] { let mut g = *b; g.dice = Dice::Fixed(0.5); g.send([x[0], x[1], y[0], y[1]], &mut Sends { judge, c }); a.push(if g.over() { 1.0 - g.winner.min(1) as f32 } else { Search::new(judge, c, l, seed ^ a.len() as u64).run(&g).value }); } }
    let (p, _) = nash(&a, n, m, 500); let mut k = 0; for i in 0..p[me].len() { if p[me][i] > p[me][k] { k = i; } } o[me][k]
}
/// Which four to bring and lead: the game between all plans of both sides, each pair first worth what the evaluation says of the
/// opening position, then searched where both sides' mixes meet, until time is up
pub fn preview<J: Judge>(judge: &J, a: &[Mon], b: &[Mon], lim: Limits, seed: u64) -> ([Vec<(crate::bring::Plan, f32)>; 2], f32) {
    use crate::bring::{pick, plans}; let t0 = Instant::now(); let (pa, pb) = (plans(a.len()), plans(b.len())); let big = chart6(a, b); let (n, m) = (pa.len(), pb.len()); let mut r = Rng::new(seed);
    let open = |x: usize, y: usize, dice: Dice| { let mut c = Chart::default(); for i in 0..4 { for j in 0..4 { let [u, v] = big[pa[x][i] as usize][pb[y][j] as usize]; (c.best[0][i][j], c.more[0][i][j]) = u; (c.best[1][j][i], c.more[1][j][i]) = v; } }
        let mut g = Battle::new(&pick(a, &pa[x]), &pick(b, &pb[y]), dice); g.start(&mut Sends { judge, c: &c }); (g, c) };
    let mut fixed = vec![0.0f32; n * m]; for x in 0..n { for y in 0..m { let (g, c) = open(x, y, Dice::Fixed(0.5)); fixed[x * m + y] = judge.value(&g, &c); } }
    let mut val = fixed.clone(); let mut sum = vec![(0.0f32, 0.0f32); n * m]; let (mut p, mut v) = nash(&val, n, m, 300); let mut k = 0;
    let l = Limits { nodes: 24, root: 12, time: Duration::from_millis(100), ..lim };
    while t0.elapsed() < lim.time { k += 1;
        let near = |s: usize| -> Vec<f32> { let q: Vec<f32> = if s == 0 { (0..n).map(|i| (0..m).map(|j| val[i * m + j] * p[1][j]).sum()).collect() } else { (0..m).map(|j| -(0..n).map(|i| val[i * m + j] * p[0][i]).sum::<f32>()).collect() }; let top = q.iter().cloned().fold(f32::MIN, f32::max); let w: Vec<f32> = q.iter().map(|x| ((x - top) / 0.01).exp()).collect(); let t: f32 = w.iter().sum(); w.iter().zip(&p[s]).map(|(w, p)| 0.8 * p + 0.2 * w / t).collect() };
        let (px, py) = (near(0), near(1)); let (mut bk, mut bv) = (0, -1.0); for i in 0..n { for j in 0..m { let w = px[i] * py[j] / (1.0 + sum[i * m + j].1); if w > bv { bv = w; bk = i * m + j; } } }
        let (g, c) = open(bk / m, bk % m, Dice::Keyed(r.next())); let x = if g.over() { 0.5 } else { Search::new(judge, &c, l, r.next()).run(&g).value }; let e = &mut sum[bk]; e.0 += x; e.1 += 1.0; val[bk] = (0.3 * fixed[bk] + e.0) / (0.3 + e.1);
        if k % 4 == 0 { let (q, w) = nash(&val, n, m, 60); p = q; v = w; }
    }
    if k > 0 { let (q, w) = nash(&val, n, m, 600); p = q; v = w; }
    let mix = |s: usize, ps: &[crate::bring::Plan]| { let top = p[s].iter().cloned().fold(0.0, f32::max); let l: Vec<_> = ps.iter().zip(&p[s]).filter(|x| *x.1 >= 0.1 * top).map(|(a, &w)| (*a, w)).collect(); let t: f32 = l.iter().map(|x| x.1).sum(); l.into_iter().map(|(a, w)| (a, w / t)).collect() };
    ([mix(0, &pa), mix(1, &pb)], v)
}
fn chart6(a: &[Mon], b: &[Mon]) -> Vec<Vec<[(f32, [f32; 4]); 2]>> { a.iter().map(|x| b.iter().map(|y| pair(x, y)).collect()).collect() }
