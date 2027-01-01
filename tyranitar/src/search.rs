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

/// `quick` is what the predictions of the other side see of a position. They were trained on one network's values and keep to it when `value` is another's
pub trait Judge { fn value(&self, b: &Battle, c: &Chart) -> f32; fn quick(&self, b: &Battle, c: &Chart) -> f32 { self.value(b, c) } /// a cheap look, to choose the moves worth a better one
    fn brief(&self, b: &Battle, c: &Chart) -> f32 { self.quick(b, c) } /// both sides' joint actions with their chances, if it knows (`policy.rs`)
    fn moves(&self, _b: &Battle, _c: &Chart) -> Option<[Vec<(Joint, f32)>; 2]> { None } }
impl<T: Judge + ?Sized> Judge for Box<T> { fn value(&self, b: &Battle, c: &Chart) -> f32 { (**self).value(b, c) } fn quick(&self, b: &Battle, c: &Chart) -> f32 { (**self).quick(b, c) } fn brief(&self, b: &Battle, c: &Chart) -> f32 { (**self).brief(b, c) } fn moves(&self, b: &Battle, c: &Chart) -> Option<[Vec<(Joint, f32)>; 2]> { (**self).moves(b, c) } }
/// The fitted linear evaluation
pub struct Linear;
impl Judge for Linear { fn value(&self, b: &Battle, c: &Chart) -> f32 { eval(b, c, &WEIGHTS) } }

#[derive(Clone, Copy, Debug)]
pub struct Limits { pub time: Duration, pub nodes: usize, /// actions a side in the root's game
    pub root: usize, /// single actions per Pokémon and joint actions a side in the games below
    pub one: usize, pub joint: usize, /// how much the static value of a cell counts against one position reached through it
    pub trust: f32, /// how fast a cell gets new rolls instead of a deeper look at old ones
    pub widen: f32, pub explore: f32, /// how many of a side's best Mega turns are also tried without the Mega Evolution, on the first turn of the tree
    pub hold: usize, /// how much better, in win chance, holding it back has to look
    pub shy: f32, /// the best few of our actions played on at the end, see `Race`
    pub race: Race, /// at preview, how slowly what the searches change spreads to plans alike; 0: not at all
    pub alike: f32, /// in a game as good as decided, what all the HP left on one side is worth, so that the winner gets on with it; 0: nothing
    pub press: f32, /// share of the walks in which one side strays from its mix; every walk then draws its line from the mixes instead of taking the cell most in need; 0: off
    pub stray: f32, /// actions a side in the games below the root by the move-choosing network, and how many it puts forward for the root's (0: the small network of `brief` and rough scores choose)
    pub see: usize, pub first: usize, /// a new position below the root starts with this many of its `see` actions a side and gets the others when the search comes back to it for the `back`th time; 0: all at once
    pub start: usize, pub back: u32 }
/// The last `share` of a turn's time plays our `keep` best actions on against the same expected replies with the same dice: `turns` more turns
/// as the fast pilot plays them, then the evaluation (or the result). `weight` is how far to go from the search's differences to the race's
#[derive(Clone, Copy, Debug, PartialEq)] pub struct Race { pub share: f32, pub turns: u8, pub keep: usize, pub weight: f32 }
pub const NO_RACE: Race = Race { share: 0.0, turns: 0, keep: 6, weight: 1.0 };
/// so many games of a race count as much as the search does
const DOUBT: f32 = 60.0;
pub const LIMITS: Limits = Limits { time: Duration::from_millis(2000), nodes: usize::MAX, root: 24, one: 5, joint: 8, trust: 0.5, widen: 0.6, explore: 0.1, hold: 0, shy: 0.0, race: NO_RACE, alike: 30.0, press: 0.05, stray: 0.0, see: 6, first: 24, start: 0, back: 2 };

struct Node { b: Battle, js: [Vec<Joint>; 2], fixed: Vec<f32>, val: Vec<f32>, n: Vec<u32>, kids: Vec<Vec<u32>>, p: [Vec<f32>; 2], v: f32, visits: u32, since: u32, /// actions that wait for a second visit, see `Limits::start`
    rest: [Vec<Joint>; 2] }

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

pub struct Search<'a, J: Judge> { judge: &'a J, c: &'a Chart, lim: Limits, nodes: Vec<Node>, r: Rng, pub sims: u64, deepest: u32, /// the turn the tree ends at
    until: u8, lean: Option<Lean>, q: Vec<f32>, /// one of several worlds: the first game is solved with the others'
    shared: bool, ok: Option<&'a dyn Fn(&Joint) -> bool>, me: usize }
/// The same action with the Mega Evolution kept for later, if it has one
pub fn plain(j: &Joint) -> Option<Joint> { let mut out = *j; let mut any = false; for a in &mut out { if let Act::Move { mega, .. } = a { any |= *mega; *mega = false; } } any.then_some(out) }
/// Whether `side` passes up a Mega Evolution with this action
pub fn late(b: &Battle, side: usize, j: &Joint) -> bool { !j.iter().any(|a| matches!(a, Act::Move { mega: true, .. })) && (0..2).any(|k| matches!(j[k], Act::Move { .. }) && b.up(side * 2 + k) && b.can_mega(side * 2 + k)) }
/// What `side` is expected to do, and how much to count on it: that share of the time it does that, else its best against us
#[derive(Clone)] pub struct Lean { pub side: usize, pub mix: Vec<(Joint, f32)>, pub trust: f32 }
/// What a search found: both sides' actions with their shares, the value, and how far it looked
pub struct Found { pub mix: [Vec<(Joint, f32)>; 2], pub value: f32, pub nodes: usize, pub sims: u64, pub depth: u32, pub mean_depth: f32, /// games of a race, for each action in it
    pub raced: usize }

impl<'a, J: Judge> Search<'a, J> {
    pub fn new(judge: &'a J, c: &'a Chart, lim: Limits, seed: u64) -> Self { Search { judge, c, lim, nodes: vec![], r: Rng::new(seed), sims: 0, until: MAX_TURNS, deepest: 0, lean: None, q: vec![], shared: false, ok: None, me: 0 } }
    pub fn leaning(mut self, l: Option<Lean>) -> Self { self.lean = l.filter(|l| l.trust > 0.0 && !l.mix.is_empty()); self }
    /// The first game's solution, with the expected play mixed into the other side's
    fn settle(&self, a: &[f32], n: usize, m: usize, iters: usize) -> ([Vec<f32>; 2], f32) {
        let Some(l) = &self.lean else { return nash(a, n, m, iters) }; let (t, q) = (l.trust, &self.q); let mut z = a.to_vec();
        if l.side == 1 { for i in 0..n { let e: f32 = (0..m).map(|k| a[i * m + k] * q[k]).sum(); for k in 0..m { z[i * m + k] = (1.0 - t) * a[i * m + k] + t * e; } } } else { for k in 0..m { let e: f32 = (0..n).map(|i| a[i * m + k] * q[i]).sum(); for i in 0..n { z[i * m + k] = (1.0 - t) * a[i * m + k] + t * e; } } }
        let (mut p, v) = nash(&z, n, m, iters); for (x, q) in p[l.side].iter_mut().zip(q) { *x = (1.0 - t) * *x + t * q; } (p, v)
    }
    fn expect(&mut self, j: &[Vec<(Joint, f32)>; 2]) { if let Some(l) = &self.lean { let q: Vec<f32> = j[l.side].iter().map(|x| l.mix.iter().find(|y| y.0 == x.0).map_or(0.0, |y| y.1)).collect(); let t: f32 = q.iter().sum(); self.q = q.iter().map(|x| if t > 0.0 { x / t } else { 1.0 / q.len() as f32 }).collect(); } }
    fn ahead(&mut self, b: &Battle, x: &Joint, y: &Joint) -> f32 { let mut g = *b; g.dice = Dice::Fixed(0.5); g.play_turn([x[0], x[1], y[0], y[1]], &mut Bench(self.c)); self.sims += 1; self.score(&g) }
    /// The same at a glance, see `Judge::brief`
    fn glance(&mut self, b: &Battle, x: &Joint, y: &Joint) -> f32 { let mut g = *b; g.dice = Dice::Fixed(0.5); g.play_turn([x[0], x[1], y[0], y[1]], &mut Bench(self.c)); self.sims += 1; if g.over() { self.score(&g) } else { self.judge.brief(&g, self.c) } }
    fn score(&self, g: &Battle) -> f32 {
        let e = self.lim.press; if g.over() { return if g.winner == 0 { 1.0 + e } else if g.winner == 1 { -e } else { 0.5 }; }
        let v = self.judge.value(g, self.c); if e == 0.0 { return v; }
        let left = |s: usize| -> f32 { g.sides[s].mons.iter().map(|m| m.hp as f32 / (m.stats[0] as f32).max(1.0)).sum::<f32>() / 4.0 }; v + e * (2.0 * v - 1.0).powi(8) * (left(0) - left(1))
    }
    /// A side's `keep` best joint actions: by the value against the other side's likeliest action and its best answers
    fn narrow(&mut self, b: &Battle, j: &mut [Vec<(Joint, f32)>; 2], keep: usize, fast: bool) {
        if j[0].len() <= keep && j[1].len() <= keep { return; }
        let top = |v: &Vec<(Joint, f32)>| v.iter().max_by(|x, y| x.1.total_cmp(&y.1)).unwrap().0;
        let mut foe = [vec![top(&j[0])], vec![top(&j[1])]]; let mut sum = [vec![0.0f32; j[0].len()], vec![0.0f32; j[1].len()]];
        for round in 0..2 {
            let mut add: [Option<Joint>; 2] = [None, None];
            for s in 0..2 {
                let Some(f) = foe[1 - s].get(round).copied() else { continue };
                for k in 0..j[s].len() { let e = j[s][k].0; let (x, y) = if s == 0 { (e, f) } else { (f, e) }; let v = if fast { self.glance(b, &x, &y) } else { self.ahead(b, &x, &y) }; sum[s][k] += if s == 0 { v } else { 1.0 - v }; }
                let mut o: Vec<usize> = (0..j[s].len()).collect(); o.sort_by(|&x, &y| (sum[s][y] + 0.02 * j[s][y].1).total_cmp(&(sum[s][x] + 0.02 * j[s][x].1))); add[s] = o.iter().map(|&k| j[s][k].0).find(|x| !foe[s].contains(x));
            }
            for s in 0..2 { if let Some(x) = add[s] { foe[s].push(x); } }
        }
        for s in 0..2 { if j[s].len() > keep { let mut o: Vec<usize> = (0..j[s].len()).collect(); let sc = |k: usize| sum[s][k] / 2.0 + 0.02 * j[s][k].1; o.sort_by(|&x, &y| sc(y).total_cmp(&sc(x))); o.truncate(keep); j[s] = o.into_iter().map(|k| j[s][k]).collect(); } }
    }
    /// Both sides' actions for a node, best first
    pub fn menus(&mut self, b: &Battle, root: bool, keep: usize) -> [Vec<Joint>; 2] { let mut g = *b; g.dice = Dice::Fixed(0.5); let mut j: [Vec<(Joint, f32)>; 2] = [vec![], vec![]]; for s in 0..2 { joints(&g, s, if root { 14 } else { self.lim.one }, &mut j[s]); } self.narrow(&g, &mut j, keep, !root); j.map(|l| l.into_iter().map(|x| x.0).collect()) }
    fn grow(&mut self, b: Battle, root: bool) -> u32 {
        let id = self.nodes.len() as u32;
        if root { self.until = MAX_TURNS.max(b.turn.saturating_add(20)); }      // a long game still has to be played
        if b.over() || !root && b.turn >= self.until { let v = self.score(&b); self.nodes.push(Node { b, js: [vec![], vec![]], fixed: vec![], val: vec![], n: vec![], kids: vec![], p: [vec![], vec![]], v, visits: 0, since: 0, rest: [vec![], vec![]] }); return id; }
        let k = if root { self.lim.first } else { self.lim.see }; let told = if k > 0 { self.judge.moves(&b, self.c) } else { None }; let known = told.is_some();
        let mut j: [Vec<(Joint, f32)>; 2] = told.unwrap_or_default(); if !known { for s in 0..2 { joints(&b, s, if root { 14 } else { self.lim.one }, &mut j[s]); } }
        if root { if let Some(ok) = self.ok { let me = self.me; if j[me].iter().any(|x| ok(&x.0)) { j[me].retain(|x| ok(&x.0)); } } }
        if known { for l in &mut j { crate::policy::likeliest(l, k); } } else { self.narrow(&b, &mut j, if root { 2 * self.lim.root } else { self.lim.joint }, !root); }
        if root && self.lim.hold > 0 { for s in 0..2 { if self.shared && s != self.me { continue; } let l: Vec<(Joint, f32)> = j[s].iter().filter_map(|x| plain(&x.0).map(|y| (y, x.1))).take(self.lim.hold).collect(); for x in l { if self.ok.map_or(true, |ok| s != self.me || ok(&x.0)) && !j[s].iter().any(|y| y.0 == x.0) { j[s].push(x); } } } }
        if root { if let Some(l) = &self.lean { let mut o: Vec<&(Joint, f32)> = l.mix.iter().collect(); o.sort_by(|x, y| y.1.total_cmp(&x.1)); for x in o.iter().take(12) { if !j[l.side].iter().any(|y| y.0 == x.0) { j[l.side].push((x.0, 0.0)); } } } self.expect(&j); }
        let mut rest = [vec![], vec![]]; if !root && known && self.lim.start > 0 { for s in 0..2 { if j[s].len() > self.lim.start { rest[s] = j[s].split_off(self.lim.start).into_iter().map(|x| x.0).collect(); } } }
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
        self.nodes.push(Node { b, js, fixed: a.clone(), val: a, n: vec![0; n * m], kids: vec![vec![]; n * m], p: sol.0, v: sol.1, visits: 0, since: 0, rest }); id
    }
    /// Gives a node the actions that waited, and keeps what is known of the others
    fn widen(&mut self, id: usize) {
        let x = &mut self.nodes[id]; let b = x.b; let old = [x.js[0].len(), x.js[1].len()]; let rest = std::mem::take(&mut x.rest); for (l, r) in x.js.iter_mut().zip(rest) { l.extend(r); }
        let js = x.js.clone(); let (n, m) = (js[0].len(), js[1].len()); let (fixed, val, seen, mut kids) = (std::mem::take(&mut x.fixed), std::mem::take(&mut x.val), std::mem::take(&mut x.n), std::mem::take(&mut x.kids));
        let (mut f2, mut v2, mut n2, mut k2) = (vec![0.0f32; n * m], vec![0.0f32; n * m], vec![0u32; n * m], vec![vec![]; n * m]);
        for i in 0..n { for k in 0..m { let q = i * m + k; if i < old[0] && k < old[1] { let o = i * old[1] + k; f2[q] = fixed[o]; v2[q] = val[o]; n2[q] = seen[o]; k2[q] = std::mem::take(&mut kids[o]); } else { let v = self.ahead(&b, &js[0][i], &js[1][k]); f2[q] = v; v2[q] = v; } } }
        let (p, v) = nash(&v2, n, m, 60); let x = &mut self.nodes[id]; x.fixed = f2; x.val = v2; x.n = n2; x.kids = k2; x.p = p; x.v = v;
    }
    /// One walk from `id` down to a new node and back
    fn walk(&mut self, id: u32, depth: u32) -> u32 {
        let id = id as usize; self.nodes[id].visits += 1; if self.nodes[id].val.is_empty() { return depth; }
        if self.nodes[id].visits + 1 >= self.lim.back && self.nodes[id].rest.iter().any(|r| !r.is_empty()) { self.widen(id); }
        // the cell most in need of a look: likely under both mixes, or a good answer to the other's, and little visited
        let (n, m) = (self.nodes[id].js[0].len(), self.nodes[id].js[1].len()); let e = self.lim.explore;
        let k = if self.lim.stray > 0.0 {
            let (u, z) = (self.r.f() as f32, self.lim.stray); let off = [u < z / 2.0, u >= z / 2.0 && u < z]; let f = [self.r.f() as f32, self.r.f() as f32]; let half = self.r.f() < 0.5; let x = &self.nodes[id];
            let of = |w: &[f32], f: f32| -> usize { let t: f32 = w.iter().sum(); let mut f = f * t; for (i, w) in w.iter().enumerate() { f -= w; if f < 0.0 { return i; } } w.len() - 1 };
            let go = |s: usize| -> usize { let len = if s == 0 { n } else { m }; if !off[s] { return of(&x.p[s], f[s]); } if half { return ((f[s] * len as f32) as usize).min(len - 1); }
                let v: Vec<f32> = (0..len).map(|i| if s == 0 { (0..m).map(|k| x.val[i * m + k] * x.p[1][k]).sum::<f32>() } else { -(0..n).map(|k| x.val[k * m + i] * x.p[0][k]).sum::<f32>() }).collect();
                let top = v.iter().cloned().fold(f32::MIN, f32::max); let w: Vec<f32> = v.iter().map(|v| ((v - top) / 0.03).exp()).collect(); of(&w, f[s]) };
            go(0) * m + go(1)
        } else { let x = &self.nodes[id];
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
        if depth > 0 || (x.since >= 6 && !self.shared) { x.since = 0; let x = &self.nodes[id]; let (p, v) = if depth == 0 { self.settle(&x.val, n, m, 150) } else { nash(&x.val, n, m, 40) }; let x = &mut self.nodes[id]; x.p = p; x.v = v; }
        d
    }
    /// The search, and what it teaches `policy.rs`: of each side's actions in the root's game, half its mix and half how close each comes to
    /// the best answer (`soft` of win chance is a factor of e)
    pub fn lesson(mut self, b: &Battle, soft: f32) -> (Found, [Vec<(Joint, f32)>; 2]) {
        let f = self.think(b); let x = &self.nodes[0]; let (n, m) = (x.js[0].len(), x.js[1].len()); if n == 0 { return (f, [vec![], vec![]]); }
        let l = [0, 1].map(|s| { let (len, sg) = if s == 0 { (n, 1.0) } else { (m, -1.0) };
            let v: Vec<f32> = (0..len).map(|i| sg * if s == 0 { (0..m).map(|k| x.val[i * m + k] * x.p[1][k]).sum::<f32>() } else { (0..n).map(|k| x.val[k * m + i] * x.p[0][k]).sum::<f32>() }).collect();
            let top = v.iter().cloned().fold(f32::MIN, f32::max); let w: Vec<f32> = v.iter().map(|v| ((v - top) / soft).exp()).collect(); let t: f32 = w.iter().sum();
            x.js[s].iter().enumerate().map(|(i, j)| (*j, 0.5 * w[i] / t + 0.5 * f.mix[s].iter().find(|q| q.0 == *j).map_or(0.0, |q| q.1))).collect() }); (f, l)
    }
    /// The search, and the root's game as it ended: both sides' actions, side 0's win chance in each cell, both mixes
    pub fn game(mut self, b: &Battle) -> (Found, [Vec<Joint>; 2], Vec<f32>, [Vec<f32>; 2]) { let f = self.think(b); let x = &self.nodes[0]; let (n, m) = (x.js[0].len(), x.js[1].len()); let p = if n > 0 { nash(&x.val, n, m, 3000).0 } else { x.p.clone() }; (f, x.js.clone(), x.val.clone(), p) }
    pub fn run(mut self, b: &Battle) -> Found { self.think(b) }
    fn think(&mut self, b: &Battle) -> Found {
        let t0 = Instant::now(); let mut g = *b; g.dice = Dice::Fixed(0.5); self.grow(g, true); let mut total = 0u64; let mut walks = 0u64;
        if self.nodes[0].val.len() > 1 { while self.nodes.len() < self.lim.nodes && t0.elapsed() < self.lim.time { let d = self.walk(0, 0); walks += 1; total += d as u64; self.deepest = self.deepest.max(d); if walks > 2 * self.lim.nodes as u64 { break; } } }
        let x = &self.nodes[0]; let (n, m) = (x.js[0].len(), x.js[1].len()); let (p, value) = if n > 0 { self.settle(&x.val, n, m, 1000) } else { (x.p.clone(), x.v) };
        let mix = [0, 1].map(|s| { let top = p[s].iter().cloned().fold(0.0, f32::max); let v: Vec<(Joint, f32)> = x.js[s].iter().zip(&p[s]).filter(|(_, &w)| w >= 0.1 * top).map(|(j, &w)| (*j, w)).collect(); let t: f32 = v.iter().map(|x| x.1).sum(); v.into_iter().map(|(j, w)| (j, w / t)).collect() });
        Found { mix, value, nodes: self.nodes.len(), sims: self.sims, depth: self.deepest + 1, mean_depth: 1.0 + total as f32 / walks.max(1) as f32, raced: 0 }
    }
}
/// One possible state of what we can't see: the position with their sets filled in, and what they are expected to do there
pub struct World { pub b: Battle, pub chart: Chart, pub lean: Option<Lean> }
/// `me`'s chances, one matrix a world (rows are `me`'s actions, the same in all; columns the other side's in that world), every
/// world as likely as the next. `me` has one mix for all of them, for it can't tell them apart; the other side knows its own
/// sets and answers in each. Gives the mix, the answers, and the value in each world.
pub fn nash_worlds(a: &[Vec<f32>], n: usize, iters: usize) -> (Vec<f32>, Vec<Vec<f32>>, Vec<f32>) {
    let ms: Vec<usize> = a.iter().map(|a| a.len() / n).collect(); let w = 1.0 / a.len() as f32;
    let norm = |r: &[f32], o: &mut [f32]| { let t: f32 = r.iter().sum(); if t > 1e-12 { for (o, x) in o.iter_mut().zip(r) { *o = x / t; } } else { let u = 1.0 / r.len() as f32; o.iter_mut().for_each(|o| *o = u); } };
    let (mut rx, mut px, mut sx) = (vec![0.0f32; n], vec![1.0 / n as f32; n], vec![0.0f32; n]); let mut vx = vec![0.0f32; n];
    let mut ry: Vec<Vec<f32>> = ms.iter().map(|&m| vec![0.0; m]).collect(); let mut py: Vec<Vec<f32>> = ms.iter().map(|&m| vec![1.0 / m as f32; m]).collect(); let mut sy = ry.clone(); let mut vy = ry.clone();
    for k in 1..=iters { let t = k as f32;
        vx.iter_mut().for_each(|x| *x = 0.0); for (z, a) in a.iter().enumerate() { let m = ms[z]; for i in 0..n { vx[i] += w * a[i * m..i * m + m].iter().zip(&py[z]).map(|(x, y)| x * y).sum::<f32>(); } }
        let e: f32 = vx.iter().zip(&px).map(|(x, y)| x * y).sum(); for i in 0..n { rx[i] = (rx[i] + vx[i] - e).max(0.0); } norm(&rx, &mut px);
        for (z, a) in a.iter().enumerate() { let m = ms[z]; let v = &mut vy[z]; v.iter_mut().for_each(|x| *x = 0.0); for i in 0..n { let q = px[i]; if q > 0.0 { for (y, x) in v.iter_mut().zip(&a[i * m..i * m + m]) { *y += q * x; } } }
            let e: f32 = v.iter().zip(&py[z]).map(|(x, y)| x * y).sum(); for j in 0..m { ry[z][j] = (ry[z][j] + e - v[j]).max(0.0); } norm(&ry[z], &mut py[z]); for j in 0..m { sy[z][j] += t * py[z][j]; } }
        for i in 0..n { sx[i] += t * px[i]; }
    }
    let t = (iters * (iters + 1) / 2) as f32; sx.iter_mut().for_each(|x| *x /= t); sy.iter_mut().flatten().for_each(|x| *x /= t);
    let v = a.iter().enumerate().map(|(z, a)| (0..n).map(|i| sx[i] * a[i * ms[z]..(i + 1) * ms[z]].iter().zip(&sy[z]).map(|(x, y)| x * y).sum::<f32>()).sum()).collect(); (sx, sy, v)
}
impl<J: Judge> Search<'_, J> {
    /// The first game from `me`'s point of view, the expected play mixed in
    fn mine(&self, me: usize) -> Vec<f32> {
        let x = &self.nodes[0]; let (n, m) = (x.js[0].len(), x.js[1].len()); let mut a: Vec<f32> = if me == 0 { x.val.clone() } else { (0..m).flat_map(|k| (0..n).map(move |i| (i, k))).map(|(i, k)| 1.0 - x.val[i * m + k]).collect() };
        if let Some(l) = &self.lean { let h = self.q.len(); for row in a.chunks_exact_mut(h) { let e: f32 = row.iter().zip(&self.q).map(|(x, y)| x * y).sum(); row.iter_mut().for_each(|x| *x = (1.0 - l.trust) * *x + l.trust * e); } } a
    }
    fn set(&mut self, me: usize, p: &[f32], q: &[f32], v: f32) { let q: Vec<f32> = match &self.lean { Some(l) => q.iter().zip(&self.q).map(|(x, y)| (1.0 - l.trust) * x + l.trust * y).collect(), None => q.to_vec() }; let x = &mut self.nodes[0]; x.p[me] = p.to_vec(); x.p[1 - me] = q; x.v = if me == 0 { v } else { 1.0 - v }; }
    /// Gives `me` exactly these actions in the first game
    fn offer(&mut self, me: usize, list: &[Joint]) {
        let (b, js, fixed) = { let x = &self.nodes[0]; (x.b, x.js.clone(), x.fixed.clone()) }; let old = js[1].len(); let mut g = b; g.dice = Dice::Fixed(0.5);
        let new = if me == 0 { [list.to_vec(), js[1].clone()] } else { [js[0].clone(), list.to_vec()] }; let m = new[1].len(); let mut a = vec![0.0f32; new[0].len() * m]; let had: Vec<Option<usize>> = list.iter().map(|x| js[me].iter().position(|y| y == x)).collect();
        for i in 0..new[0].len() { for k in 0..m { let h = if me == 0 { had[i].map(|z| z * old + k) } else { had[k].map(|z| i * old + z) }; a[i * m + k] = match h { Some(h) => fixed[h], None => self.ahead(&g, &new[0][i], &new[1][k]) }; } }
        let c = a.len(); let x = &mut self.nodes[0]; x.js = new; x.fixed = a.clone(); x.val = a; x.n = vec![0; c]; x.kids = vec![vec![]; c];
    }
}
/// What `me` does when the sets behind the position could be any of `worlds`: a tree for each, one first move for all.
/// `ok` tells which of `me`'s actions are allowed.
pub fn search_worlds<J: Judge>(judge: &J, worlds: &[World], me: usize, ok: Option<&dyn Fn(&Joint) -> bool>, lim: Limits, seed: u64) -> Found { search_worlds_with(judge, worlds, me, ok, None, lim, seed) }
/// The same with something known of some of `me`'s actions that the search can't see: `more` is added to their win chances
pub fn search_worlds_with<J: Judge>(judge: &J, worlds: &[World], me: usize, ok: Option<&dyn Fn(&Joint) -> bool>, more: Option<&dyn Fn(&Joint) -> f32>, lim: Limits, seed: u64) -> Found {
    let t0 = Instant::now(); let mut t: Vec<Search<J>> = worlds.iter().enumerate().map(|(z, w)| { let mut s = Search::new(judge, &w.chart, lim, seed ^ (z as u64) << 32).leaning(w.lean.clone()); s.shared = true; s.ok = ok; s.me = me; let mut g = w.b; g.dice = Dice::Fixed(0.5); s.grow(g, true); s }).collect();
    let mut all: Vec<(Joint, f32)> = vec![]; for s in &t { let x = &s.nodes[0]; for (j, p) in x.js[me].iter().zip(&x.p[me]) { match all.iter_mut().find(|y| y.0 == *j) { Some(y) => y.1 += p + 0.01, None => all.push((*j, p + 0.01)) } } }
    let none = |t: &[Search<J>]| Found { mix: [vec![], vec![]], value: t.iter().map(|s| s.nodes[0].v).sum::<f32>() / t.len() as f32, nodes: t.len(), sims: 0, depth: 0, mean_depth: 0.0, raced: 0 };
    t.retain(|s| !s.nodes[0].val.is_empty()); if t.is_empty() || all.is_empty() { return none(&t); }
    all.sort_by(|x, y| y.1.total_cmp(&x.1)); all.truncate(lim.root); let list: Vec<Joint> = all.iter().map(|x| x.0).collect(); let n = list.len(); let late: Vec<bool> = list.iter().map(|x| lim.hold > 0 && late(&worlds[0].b, me, x)).collect(); for s in &mut t { if s.nodes[0].js[me] != list { s.offer(me, &list); } }
    let mut push = vec![0.0f32; n]; let mut raced = 0; for i in 0..n { if late[i] { push[i] -= lim.shy; } if let Some(more) = more { push[i] += more(&list[i]); } }
    let solve = |t: &mut Vec<Search<J>>, push: &[f32], iters: usize| -> Vec<f32> { let a: Vec<Vec<f32>> = t.iter().map(|s| { let mut a = s.mine(me); let m = a.len() / n; for (r, l) in a.chunks_exact_mut(m).zip(push) { if *l != 0.0 { r.iter_mut().for_each(|x| *x += l); } } a }).collect(); let (p, q, v) = nash_worlds(&a, n, iters); for (z, s) in t.iter_mut().enumerate() { s.set(me, &p, &q[z], v[z]); } p };
    solve(&mut t, &push, 400); let (mut k, mut total) = (0usize, 0u64);
    if t.iter().any(|s| s.nodes[0].val.len() > 1) { let race = lim.time.mul_f32(1.0 - lim.race.share); while t0.elapsed() < race && k < lim.nodes { let z = k % t.len(); let d = t[z].walk(0, 0); t[z].deepest = t[z].deepest.max(d); total += d as u64; k += 1; if k % 6 == 0 { solve(&mut t, &push, 150); } } }
    let mut p = solve(&mut t, &push, 1000);
    if lim.race.share > 0.0 && n > 1 {
        let q: Vec<Vec<f32>> = t.iter().map(|s| s.nodes[0].p[1 - me].clone()).collect(); let at = |s: &Search<J>, i: usize, k: usize| { let x = &s.nodes[0]; let m = x.js[1].len(); if me == 0 { x.val[i * m + k] } else { 1.0 - x.val[k * m + i] } };
        let u: Vec<f32> = (0..n).map(|i| t.iter().zip(&q).map(|(s, q)| q.iter().enumerate().map(|(k, w)| w * at(s, i, k)).sum::<f32>()).sum::<f32>() / t.len() as f32).collect();
        let mut o: Vec<usize> = (0..n).collect(); o.sort_by(|&x, &y| (u[y] + push[y] + 0.02 * p[y]).total_cmp(&(u[x] + push[x] + 0.02 * p[x]))); o.truncate(lim.race.keep); let mut sum = vec![0.0f32; o.len()]; let mut r = Rng::new(seed ^ 0xACE); let mut g = 0usize;
        if o.len() > 1 { while t0.elapsed() < lim.time { let z = g % t.len(); g += 1; let s = &t[z]; let x = &s.nodes[0]; let k = { let mut f = r.f() as f32; q[z].iter().position(|w| { f -= w; f < 0.0 }).unwrap_or(0) }; let dice = r.next();
            for (y, &i) in sum.iter_mut().zip(&o) { let (a, c) = (list[i], x.js[1 - me][k]); let mut b = x.b; b.dice = Dice::Keyed(dice); b.play_turn(if me == 0 { [a[0], a[1], c[0], c[1]] } else { [c[0], c[1], a[0], a[1]] }, &mut Bench(s.c));
                for _ in 0..lim.race.turns { if b.over() || b.turn >= MAX_TURNS { break; } let a = choose(&b, s.c, [&WEIGHTS; 2], [FAST; 2]); b.play_turn(a, &mut Bench(s.c)); } let v = s.score(&b); *y += if me == 0 { v } else { 1.0 - v }; } } }
        if g > 0 { let h = lim.race.weight * g as f32 / (g as f32 + DOUBT); let (ms, mu) = (sum.iter().sum::<f32>() / (g * o.len()) as f32, o.iter().map(|&i| u[i]).sum::<f32>() / o.len() as f32); for (y, &i) in sum.iter().zip(&o) { push[i] += h * ((y / g as f32 - ms) - (u[i] - mu)); } raced = g; p = solve(&mut t, &push, 1000); }
    }
    let top = p.iter().cloned().fold(0.0, f32::max); let v: Vec<(Joint, f32)> = list.iter().zip(&p).filter(|x| *x.1 >= 0.1 * top).map(|(j, &w)| (*j, w)).collect(); let z: f32 = v.iter().map(|x| x.1).sum();
    let mut mix = [vec![], vec![]]; mix[me] = v.into_iter().map(|(j, w)| (j, w / z)).collect();
    // what the other side is thought to do, over all worlds
    for s in &t { let x = &s.nodes[0]; for (j, p) in x.js[1 - me].iter().zip(&x.p[1 - me]) { let w = p / t.len() as f32; match mix[1 - me].iter_mut().find(|y: &&mut (Joint, f32)| y.0 == *j) { Some(y) => y.1 += w, None => mix[1 - me].push((*j, w)) } } }
    Found { mix, value: t.iter().map(|s| s.nodes[0].v).sum::<f32>() / t.len() as f32, nodes: t.iter().map(|s| s.nodes.len()).sum(), sims: t.iter().map(|s| s.sims).sum(), depth: t.iter().map(|s| s.deepest).max().unwrap() + 1, mean_depth: 1.0 + total as f32 / k.max(1) as f32, raced }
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
pub fn replace<J: Judge>(judge: &J, c: &Chart, b: &Battle, open: [bool; 4], me: usize, lim: Limits, seed: u64) -> [u8; 2] { replace_worlds(judge, &[(*b, c.clone(), open)], me, lim, seed) }
/// The same when their sets could be any of several
pub fn replace_worlds<J: Judge>(judge: &J, worlds: &[(Battle, Chart, [bool; 4])], me: usize, lim: Limits, seed: u64) -> [u8; 2] {
    let opts = |b: &Battle, open: &[bool; 4], s: usize| -> Vec<[u8; 2]> { let v: Vec<u8> = b.bench(s).collect(); match (open[s * 2], open[s * 2 + 1]) {
        (false, false) => vec![[NONE; 2]], (true, true) if v.len() > 1 => vec![[v[0], v[1]], [v[1], v[0]]], _ if v.is_empty() => vec![[NONE; 2]], (true, _) => v.iter().map(|&i| [i, NONE]).collect(), _ => v.iter().map(|&i| [NONE, i]).collect() } };
    let mine = opts(&worlds[0].0, &worlds[0].2, me); if mine.len() == 1 { return mine[0]; } let theirs: Vec<Vec<[u8; 2]>> = worlds.iter().map(|w| opts(&w.0, &w.2, 1 - me)).collect(); let cells = mine.len() * theirs.iter().map(|x| x.len()).sum::<usize>(); let l = Limits { time: lim.time / cells as u32, root: 12, hold: 0, ..lim }; let mut k = 0;
    let a: Vec<Vec<f32>> = worlds.iter().zip(&theirs).map(|((b, c, _), o)| { let mut a = vec![]; for x in &mine { for y in o { k += 1; let (x, y) = if me == 0 { (x, y) } else { (y, x) }; let mut g = *b; g.dice = Dice::Fixed(0.5); g.send([x[0], x[1], y[0], y[1]], &mut Sends { judge, c }); let v = if g.over() { 1.0 - g.winner.min(1) as f32 } else { Search::new(judge, c, l, seed ^ k).run(&g).value }; a.push(if me == 0 { v } else { 1.0 - v }); } } a }).collect();
    let (p, ..) = nash_worlds(&a, mine.len(), 500); let mut k = 0; for i in 0..p.len() { if p[i] > p[k] { k = i; } } mine[k]
}
/// Chances of `me`'s team by its plan (rows) and the other's, one look each with both pairs of leads out and no dice
pub fn openings<J: Judge>(judge: &J, team: &[Mon], foe: &[Mon], me: usize) -> Vec<f32> { openings_by(judge, &|g, c| judge.quick(g, c), team, foe, me) }
fn openings_by<J: Judge>(judge: &J, worth: &dyn Fn(&Battle, &Chart) -> f32, team: &[Mon], foe: &[Mon], me: usize) -> Vec<f32> {
    use crate::bring::{pick, plans}; let (pa, pb, big) = (plans(team.len()), plans(foe.len()), chart6(team, foe)); let mut v = Vec::with_capacity(pa.len() * pb.len());
    for x in &pa { for y in &pb { let c = meet(&big, x, y, me); let (p, q) = (pick(team, x), pick(foe, y)); let mut g = if me == 0 { Battle::new(&p, &q, Dice::Fixed(0.5)) } else { Battle::new(&q, &p, Dice::Fixed(0.5)) }; g.start(&mut Sends { judge, c: &c }); let z = worth(&g, &c); v.push(if me == 0 { z } else { 1.0 - z }); } } v
}
type Big = Vec<Vec<[(f32, [f32; 4]); 2]>>;
fn meet(big: &Big, x: &crate::bring::Plan, y: &crate::bring::Plan, me: usize) -> Chart { let mut c = Chart::default(); for i in 0..4 { for j in 0..4 { let [u, v] = big[x[i] as usize][y[j] as usize]; (c.best[me][i][j], c.more[me][i][j]) = u; (c.best[1 - me][j][i], c.more[1 - me][j][i]) = v; } } c }
/// Which four to bring and lead: the game between all plans of both sides, each pair first worth what the evaluation says of the
/// opening position, then searched where both sides' mixes meet, until time is up. `foes` are the other side's team as it might be
/// (once if it is known); `me`'s mix is for all of them, theirs for the first.
pub fn preview<J: Judge>(judge: &J, team: &[Mon], foes: &[Vec<Mon>], me: usize, lean: &[(&crate::picks::Reader, f32)], lim: Limits, seed: u64) -> ([Vec<(crate::bring::Plan, f32)>; 2], f32) {
    preview_known(judge, team, foes, me, lean, &Default::default(), lim, seed)
}
/// The same against a player met before
pub fn preview_known<J: Judge>(judge: &J, team: &[Mon], foes: &[Vec<Mon>], me: usize, lean: &[(&crate::picks::Reader, f32)], past: &crate::picks::Past, lim: Limits, seed: u64) -> ([Vec<(crate::bring::Plan, f32)>; 2], f32) {
    let (mix, v, _) = preview_all(judge, team, foes, me, lean, past, lim, seed); (mix, v)
}
/// The same, and how likely the other side is to bring each of its plans, the unlikely ones included
pub fn preview_all<J: Judge>(judge: &J, team: &[Mon], foes: &[Vec<Mon>], me: usize, lean: &[(&crate::picks::Reader, f32)], past: &crate::picks::Past, lim: Limits, seed: u64) -> ([Vec<(crate::bring::Plan, f32)>; 2], f32, Vec<(crate::bring::Plan, f32)>) {
    use crate::bring::{pick, plans}; let t0 = Instant::now(); let mut r = Rng::new(seed); let pa = plans(team.len()); let n = pa.len(); let extra = past.worth(&pa);
    struct Foe { pb: Vec<crate::bring::Plan>, big: Vec<Vec<[(f32, [f32; 4]); 2]>>, fixed: Vec<f32>, val: Vec<f32>, sum: Vec<(f32, f32)>, held: Vec<f32>, more: Vec<f32> }
    // rows are `me`'s plans; the battle itself has the sides in their places
    let open = |foe: &[Mon], f: &Foe, x: usize, y: usize, dice: Dice| { let c = meet(&f.big, &pa[x], &f.pb[y], me);
        let (p, q) = (pick(team, &pa[x]), pick(foe, &f.pb[y])); let mut g = if me == 0 { Battle::new(&p, &q, dice) } else { Battle::new(&q, &p, dice) }; g.start(&mut Sends { judge, c: &c }); (g, c) };
    let my = |v: f32| if me == 0 { v } else { 1.0 - v };
    let mut fs: Vec<Foe> = foes.iter().map(|foe| { let mut f = Foe { pb: plans(foe.len()), big: chart6(team, foe), fixed: openings_by(judge, &|g, c| judge.value(g, c), team, foe, me), val: vec![], sum: vec![], held: vec![0.0; plans(foe.len()).len()], more: vec![] }; f.more = vec![0.0; f.fixed.len()]; f.val = f.fixed.clone(); if !lean.is_empty() { let seen = openings(judge, team, foe, me); let s = crate::picks::sheet(&seen, &f.pb, foe, team); for (r, w) in lean { for (h, x) in f.held.iter_mut().zip(r.read(&s, &f.pb)) { *h += w * x; } } past.recall(&mut f.held, &f.pb); } f.sum = vec![(0.0, 0.0); f.val.len()]; f }).collect();
    // the other side brings what is expected of it with that share, and its best answer otherwise
    let t = lean.iter().map(|x| x.1).sum::<f32>(); let solve = |fs: &[Foe], iters: usize| { let l: Vec<Vec<f32>> = fs.iter().map(|f| { let m = f.pb.len(); f.val.chunks_exact(m).zip(&extra).flat_map(|(r, a)| { let e: f32 = r.iter().zip(&f.held).map(|(x, y)| x * y).sum(); r.iter().map(move |x| (1.0 - t) * x + e + a) }).collect() }).collect();
        let (p, mut q, v) = nash_worlds(&l, n, iters); if t > 0.0 { for (q, f) in q.iter_mut().zip(fs) { for (q, h) in q.iter_mut().zip(&f.held) { *q = (1.0 - t) * *q + h; } } } (p, q, v) }; let (mut p, mut q, mut v) = solve(&fs, 300); let mut k = 0usize;
    let l = Limits { nodes: 24, root: 12, time: Duration::from_millis(100), hold: 0, ..lim };
    while t0.elapsed() < lim.time { let z = k % foes.len(); k += 1; let m = fs[z].pb.len(); let f = &fs[z];
        let near = |v: Vec<f32>, p: &[f32]| -> Vec<f32> { let top = v.iter().cloned().fold(f32::MIN, f32::max); let w: Vec<f32> = v.iter().map(|x| ((x - top) / 0.01).exp()).collect(); let t: f32 = w.iter().sum(); w.iter().zip(p).map(|(w, p)| 0.8 * p + 0.2 * w / t).collect() };
        let px = near((0..n).map(|i| (0..m).map(|j| f.val[i * m + j] * q[z][j]).sum::<f32>() + extra[i]).collect(), &p); let py = near((0..m).map(|j| -(0..n).map(|i| f.val[i * m + j] * p[i]).sum::<f32>()).collect(), &q[z]);
        let (mut bk, mut bv) = (0, -1.0); for i in 0..n { for j in 0..m { let w = px[i] * py[j] / (1.0 + f.sum[i * m + j].1); if w > bv { bv = w; bk = i * m + j; } } }
        let (g, c) = open(&foes[z], f, bk / m, bk % m, Dice::Keyed(r.next())); let x = if g.over() { 0.5 } else { my(Search::new(judge, &c, l, r.next()).run(&g).value) }; let f = &mut fs[z]; let e = &mut f.sum[bk]; e.0 += x; e.1 += 1.0; f.val[bk] = (0.3 * (f.fixed[bk] + f.more[bk]) + e.0) / (0.3 + e.1);
        if lim.alike > 0.0 && k % 16 == 0 { let more = alike(&fs.iter().map(|f| (&f.fixed[..], &f.sum[..])).collect::<Vec<_>>(), &pa, &fs[0].pb, lim.alike); for f in &mut fs { for i in 0..f.val.len() { f.val[i] = (0.3 * (f.fixed[i] + more[i]) + f.sum[i].0) / (0.3 + f.sum[i].1); } f.more.copy_from_slice(&more); } }
        if k % 4 == 0 { (p, q, v) = solve(&fs, 60); }
    }
    if k > 0 { (p, q, v) = solve(&fs, 600); }
    let mix = |p: &[f32], ps: &[crate::bring::Plan]| -> Vec<_> { let top = p.iter().cloned().fold(0.0, f32::max); let l: Vec<_> = ps.iter().zip(p).filter(|x| *x.1 >= 0.1 * top).map(|(a, &w)| (*a, w)).collect(); let t: f32 = l.iter().map(|x| x.1).sum(); l.into_iter().map(|(a, w)| (a, w / t)).collect() };
    let mut out = [vec![], vec![]]; out[me] = mix(&p, &pa); out[1 - me] = mix(&q[0], &fs[0].pb); let all = fs[0].pb.iter().enumerate().map(|(j, y)| (*y, q.iter().map(|q| q[j]).sum::<f32>() / q.len() as f32)).collect();
    (out, my((v.iter().sum::<f32>() / v.len() as f32).clamp(0.0, 1.0)), all)
}
fn chart6(a: &[Mon], b: &[Mon]) -> Vec<Vec<[(f32, [f32; 4]); 2]>> { a.iter().map(|x| b.iter().map(|y| pair(x, y)).collect()).collect() }
/// What the searches so far say of every pair of plans beyond its first look: a sum of parts for each Pokémon led or kept back on
/// either side and for each two that meet in the lead, fitted to the differences seen, `doubt` holding each part near nothing.
/// `seen`: the first looks and the searches' sums and numbers, for each guess at the other side's sets
pub fn alike(seen: &[(&[f32], &[(f32, f32)])], pa: &[crate::bring::Plan], pb: &[crate::bring::Plan], doubt: f32) -> Vec<f32> {
    const K: usize = 61; let m = pb.len();
    let parts = |i: usize, j: usize| -> [usize; 13] { let (x, y) = (&pa[i], &pb[j]); let (a, b, c, d) = (x[0] as usize, x[1] as usize, y[0] as usize, y[1] as usize); [0, 1 + a, 1 + b, 7 + x[2] as usize, 7 + x[3] as usize, 13 + c, 13 + d, 19 + y[2] as usize, 19 + y[3] as usize, 25 + a * 6 + c, 25 + a * 6 + d, 25 + b * 6 + c, 25 + b * 6 + d] };
    let mut g = vec![[0.0f32; K]; K]; let mut h = [0.0f32; K];
    for (fixed, sum) in seen { for (k, s) in sum.iter().enumerate() { if s.1 > 0.0 { let p = parts(k / m, k % m); let w = s.1 / (0.6 + 0.4 * s.1); let d = s.0 / s.1 - fixed[k]; for &x in &p { h[x] += w * d; for &y in &p { g[x][y] += w; } } } } }
    for i in 0..K { g[i][i] += doubt; }
    // Cholesky, then two triangles
    for i in 0..K { for j in 0..=i { let mut v = g[i][j]; for q in 0..j { v -= g[i][q] * g[j][q]; } g[i][j] = if i == j { v.max(1e-6).sqrt() } else { v / g[j][j] }; } }
    for i in 0..K { for q in 0..i { h[i] -= g[i][q] * h[q]; } h[i] /= g[i][i]; } for i in (0..K).rev() { for q in i + 1..K { h[i] -= g[q][i] * h[q]; } h[i] /= g[i][i]; }
    (0..pa.len() * m).map(|k| parts(k / m, k % m).iter().map(|&x| h[x]).sum()).collect()
}
