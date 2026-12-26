//! The search.
//!
//! Both sides choose at once, so a position is a matrix game between the two sides' likeliest joint choices. A new
//! position's matrix is filled with one played-out turn per cell, judged by the network; regret matching solves it.
//! Then the tree grows where the two strategies say play will go (with a share kept for the alternatives): a cell
//! gets further samples of the turn's chance as it is visited more, and each sample grows a position of its own whose
//! value replaces the network's guess. Values are solved again on the way back up.
//!
//! What we can't see is at the root: several worlds, each a full guess at the other side's hidden sets with a weight.
//! We can't tell the worlds apart, so we have one strategy across all of them; the other side knows its own sets and
//! has one in each.
use crate::judge::*;
use std::time::{Duration, Instant};
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::choice::Choice;
use vgc::sim::Ctx;
use vgc::state::*;

#[derive(Clone, Debug)]
pub struct Params {
    /// Choices kept at the root (ours, theirs) and inside the tree.
    pub mine: usize,
    pub theirs: usize,
    pub inner: usize,
    pub time: Duration,
    /// Stop after this many growth steps (0: the clock decides).
    pub steps: usize,
    /// Share of growth steps in which one side tries something off its strategy.
    pub explore: f32,
    /// A cell visited n times holds about widen·√n samples of chance.
    pub widen: f32,
    /// Random legal choices added to each root menu (self-play: so that the priors can learn what they leave out).
    pub extra: usize,
    pub depth: usize,
    /// Team preview: how much the network's first guess of a cell counts beside one search of it.
    pub pblend: f32,
    /// Share of the opponent that is taken to play as the network's first guess says, whatever we do (0: it answers us exactly).
    pub lean: f32,
    /// Inside the tree: regret matching in which the column side answers first and the row side answers that, with `alt` times the usual rounds (0: both sides at once, the usual rounds).
    pub alt: f32,
    /// At the root: the same answering in turn (the other side answers our strategy, we answer that), with `ralt` times the usual rounds (0: as before).
    pub ralt: f32,
    /// Every solve, at the root and inside the tree, is held to the network's first guesses: each side pays `anchor` (in win chance) times
    /// the distance of its strategy from them (0: off). See `solve_anc`.
    pub anchor: f32,
    /// Samples of chance of every root cell before the tree grows (1: one, as before). The same dice for all cells of a world.
    pub base: usize,
    /// `run_many`: this many independent searches share the steps (or the time) and their answers are averaged (1: one search).
    pub runs: usize,
    /// At the root, half of the steps take our choice by how close it is to our best one against their present strategy:
    /// weight exp(-(shortfall)/voi), in win chance (0: off). The steps then go where the played move is still in doubt.
    pub voi: f32,
    /// At the root, after half of the steps our choice comes from our 4 likeliest only, after three quarters from our 2 likeliest (0: off).
    pub halve: usize,
    /// After the search, share of the opponent taken to play its searched strategy sharpened (weights to the power `mpow`,
    /// so mostly its likeliest choice) whatever we do; we answer that mixture (0: off). For opponents that play their likeliest move.
    pub mode: f32,
    pub mpow: f32,
}
impl Default for Params {
    fn default() -> Self { Params { mine: 16, theirs: 14, inner: 5, time: Duration::from_millis(1000), steps: 0, explore: 0.4, widen: 1.0, extra: 0, depth: 6, pblend: 1.0, lean: 0.0, alt: 0.0, ralt: 0.0, anchor: 0.0, base: 1, runs: 1, voi: 0.0, halve: 0, mode: 0.0, mpow: 2.0 } }
}

const LEAF: u32 = u32::MAX;
/// No numbers kept for a sample.
const NONE_KEPT: u32 = u32::MAX;
/// `h`: where the judge's kept numbers of the sample's position are (`Search::kept`), for growing it without judging it again.
#[derive(Copy, Clone)]
struct Samp { v: f32, node: u32, seed: u64, n: u32, h: u32 }
struct Node { b: Battle, a: [Vec<Choice>; 2], prior: [Vec<f32>; 2], m: Vec<f32>, cells: Vec<Vec<Samp>>, vis: Vec<u32>, reg: [Vec<f32>; 2], mix: [Vec<f32>; 2], v: f32 }

fn strategy(reg: &[f32], out: &mut [f32]) {
    let t: f32 = reg.iter().sum();
    if t > 1e-12 { for (o, r) in out.iter_mut().zip(reg) { *o = r / t } } else { out.fill(1.0 / reg.len() as f32) }
}

/// Regret matching (regrets floored at zero, later rounds weighing more) on an n×k game that the row side wants high.
/// Starts from the regrets given, leaves the average strategies in `mix`, returns the value under them.
pub fn solve(m: &[f32], n: usize, k: usize, reg: &mut [Vec<f32>; 2], mix: &mut [Vec<f32>; 2], iters: usize) -> f32 {
    if n == 1 && k == 1 { mix[0][0] = 1.0; mix[1][0] = 1.0; return m[0]; }
    let (mut x, mut y) = (vec![0f32; n], vec![0f32; k]);
    let (mut sx, mut sy) = (vec![0f32; n], vec![0f32; k]);
    let (mut ux, mut uy) = (vec![0f32; n], vec![0f32; k]);
    for t in 0..iters {
        strategy(&reg[0], &mut x);
        strategy(&reg[1], &mut y);
        uy.fill(0.0);
        for i in 0..n { let r = &m[i * k..(i + 1) * k]; ux[i] = r.iter().zip(&y).map(|(a, b)| a * b).sum(); if x[i] > 0.0 { for j in 0..k { uy[j] += x[i] * r[j] } } }
        let v: f32 = ux.iter().zip(&x).map(|(a, b)| a * b).sum();
        for i in 0..n { reg[0][i] = (reg[0][i] + ux[i] - v).max(0.0) }
        for j in 0..k { reg[1][j] = (reg[1][j] + v - uy[j]).max(0.0) }
        let w = (t + 1) as f32;
        for i in 0..n { sx[i] += w * x[i] }
        for j in 0..k { sy[j] += w * y[j] }
    }
    let tot = (iters * (iters + 1)) as f32 / 2.0;
    for i in 0..n { mix[0][i] = sx[i] / tot }
    for j in 0..k { mix[1][j] = sy[j] / tot }
    (0..n).map(|i| mix[0][i] * m[i * k..(i + 1) * k].iter().zip(&mix[1]).map(|(a, b)| a * b).sum::<f32>()).sum()
}

/// What a side gains by choice i beyond its win chance when its strategy is held to the first guesses `p`: `l`·(ln p_i − ln x_i).
/// With it a choice the first guesses like is worth playing a little more than the game alone says, and one already played more
/// than they say a little less: the solve settles near x ∝ p·exp(value / l) instead of wherever equal values leave it.
#[inline]
fn pull(l: f32, p: f32, x: f32) -> f32 { l * (p.max(1e-6).ln() - x.max(1e-3).ln()) }

/// `solve` with both sides anchored to their first guesses (`prior`) with weight `l`: regret matching on each choice's win chance
/// plus `pull`. Returns the game's own value under the strategies found (the anchor is not part of what a position is worth).
pub fn solve_anc(m: &[f32], n: usize, k: usize, reg: &mut [Vec<f32>; 2], mix: &mut [Vec<f32>; 2], iters: usize, prior: &[Vec<f32>; 2], l: f32) -> f32 {
    if n == 1 && k == 1 { mix[0][0] = 1.0; mix[1][0] = 1.0; return m[0]; }
    let (mut x, mut y) = (vec![0f32; n], vec![0f32; k]);
    let (mut sx, mut sy) = (vec![0f32; n], vec![0f32; k]);
    let (mut ux, mut uy) = (vec![0f32; n], vec![0f32; k]);
    for t in 0..iters {
        strategy(&reg[0], &mut x);
        strategy(&reg[1], &mut y);
        uy.fill(0.0);
        for i in 0..n { let r = &m[i * k..(i + 1) * k]; ux[i] = r.iter().zip(&y).map(|(a, b)| a * b).sum(); if x[i] > 0.0 { for j in 0..k { uy[j] += x[i] * r[j] } } }
        // each side's own gain: side 0 wants the value high, side 1 low
        for i in 0..n { ux[i] += pull(l, prior[0][i], x[i]) }
        for j in 0..k { uy[j] = -uy[j] + pull(l, prior[1][j], y[j]) }
        let vx: f32 = ux.iter().zip(&x).map(|(a, b)| a * b).sum();
        let vy: f32 = uy.iter().zip(&y).map(|(a, b)| a * b).sum();
        for i in 0..n { reg[0][i] = (reg[0][i] + ux[i] - vx).max(0.0) }
        for j in 0..k { reg[1][j] = (reg[1][j] + uy[j] - vy).max(0.0) }
        let w = (t + 1) as f32;
        for i in 0..n { sx[i] += w * x[i] }
        for j in 0..k { sy[j] += w * y[j] }
    }
    let tot = (iters * (iters + 1)) as f32 / 2.0;
    for i in 0..n { mix[0][i] = sx[i] / tot }
    for j in 0..k { mix[1][j] = sy[j] / tot }
    (0..n).map(|i| mix[0][i] * m[i * k..(i + 1) * k].iter().zip(&mix[1]).map(|(a, b)| a * b).sum::<f32>()).sum()
}

/// `solve` with the sides answering in turn: the column side to the row side's strategy, then the row side to that answer.
pub fn solve_alt(m: &[f32], n: usize, k: usize, reg: &mut [Vec<f32>; 2], mix: &mut [Vec<f32>; 2], iters: usize) -> f32 {
    if n == 1 && k == 1 { mix[0][0] = 1.0; mix[1][0] = 1.0; return m[0]; }
    let (mut x, mut y) = (vec![0f32; n], vec![0f32; k]);
    let (mut sx, mut sy) = (vec![0f32; n], vec![0f32; k]);
    let (mut ux, mut uy) = (vec![0f32; n], vec![0f32; k]);
    for t in 0..iters {
        strategy(&reg[0], &mut x);
        uy.fill(0.0);
        for i in 0..n { if x[i] > 0.0 { for j in 0..k { uy[j] += x[i] * m[i * k + j] } } }
        strategy(&reg[1], &mut y);
        let v: f32 = uy.iter().zip(&y).map(|(a, b)| a * b).sum();
        for j in 0..k { reg[1][j] = (reg[1][j] + v - uy[j]).max(0.0) }
        strategy(&reg[1], &mut y);
        for i in 0..n { ux[i] = m[i * k..(i + 1) * k].iter().zip(&y).map(|(a, b)| a * b).sum() }
        let v: f32 = ux.iter().zip(&x).map(|(a, b)| a * b).sum();
        for i in 0..n { reg[0][i] = (reg[0][i] + ux[i] - v).max(0.0) }
        let w = (t + 1) as f32;
        for i in 0..n { sx[i] += w * x[i] }
        for j in 0..k { sy[j] += w * y[j] }
    }
    let tot = (iters * (iters + 1)) as f32 / 2.0;
    for i in 0..n { mix[0][i] = sx[i] / tot }
    for j in 0..k { mix[1][j] = sy[j] / tot }
    (0..n).map(|i| mix[0][i] * m[i * k..(i + 1) * k].iter().zip(&mix[1]).map(|(a, b)| a * b).sum::<f32>()).sum()
}

pub fn draw(p: &[f32], r: &mut Xoshiro) -> usize {
    let mut u = r.next_f64() as f32 * p.iter().sum::<f32>();
    for (i, x) in p.iter().enumerate() { u -= x; if u < 0.0 { return i; } }
    p.len() - 1
}

/// The `k` likeliest of `ch`, and `extra` random others.
fn cut(ch: &[Choice], p: &[f32], k: usize, extra: usize, r: &mut Xoshiro) -> (Vec<Choice>, Vec<f32>) {
    let mut ix: Vec<usize> = (0..ch.len()).collect();
    ix.sort_by(|&x, &y| p[y].total_cmp(&p[x]));
    let mut rest = ix.split_off(k.min(ch.len()));
    for _ in 0..extra { if rest.is_empty() { break; } let j = r.random(rest.len() as u32) as usize; ix.push(rest.swap_remove(j)); }
    let mut pr: Vec<f32> = ix.iter().map(|&i| p[i]).collect();
    let t: f32 = pr.iter().sum::<f32>().max(1e-9);
    for v in pr.iter_mut() { *v /= t }
    (ix.iter().map(|&i| ch[i]).collect(), pr)
}

pub struct Found {
    /// Our strategy, and the other side's in each world.
    pub mix: Vec<(Choice, f32)>,
    pub theirs: Vec<Vec<(Choice, f32)>>,
    /// The searching side's chance of winning, overall and for each of its choices against the other side's strategies.
    pub value: f32,
    pub each: Vec<f32>,
    pub steps: usize,
    pub depth: f32,
    pub evals: u64,
    /// Worlds the answer rests on (fewer than given when a deadline came first; 0: none was ready and the answer is the priors).
    pub worlds: usize,
    /// With a deadline: the longest the search went without looking at the clock (on a busy machine, the longest it was kept waiting).
    pub gap: Duration,
}

fn late(hard: Option<Instant>) -> bool { hard.map_or(false, |d| Instant::now() >= d) }

pub struct Search<'a> {
    pub judge: &'a mut dyn Judge, pub p: Params, pub r: Xoshiro, nodes: Vec<Node>, kept: Vec<f32>,
    /// For closed sheets. For each world, the same position as the other side may imagine it: its own sets as in the world, ours
    /// drawn again from what it can know. From these comes a guess at how a side that cannot see our sets will play (the average
    /// of its strategies in the imagined games), and our strategy answers a mixture: `trust` of that guess, the rest an opponent
    /// who sees everything and answers us as well as it can. So what we gain from surprise is used, and what we can lose by
    /// leaning on the guess is bounded.
    pub blind: Vec<Vec<Battle>>, pub trust: f32,
    /// This opponent's habits (`habit.rs`) and the most they may weigh.
    pub habit: Option<crate::habit::Habit>, pub cap: f32,
    /// A hard limit: `run` returns by then (give or take one step of a few hundred microseconds and the last solve, for which it
    /// leaves room), with what it has: fewer worlds, fewer steps, at worst the priors. Without one only `p.time` and `p.steps`
    /// end the growth, and everything before the growth runs to its end.
    pub deadline: Option<Instant>,
}

impl<'a> Search<'a> {
    pub fn new(judge: &'a mut dyn Judge, p: Params, seed: u64) -> Search<'a> { Search { judge, p, r: Xoshiro::new(seed), nodes: vec![], kept: vec![], blind: vec![], trust: 0.0, habit: None, cap: 0.0, deadline: None } }

    fn play(&mut self, b: &Battle, c: [Choice; 2], seed: u64) -> Battle { let mut t = *b; t.choose(&mut Ctx::new(&mut Xoshiro::new(seed)), c); t }
    /// Judges positions and keeps the judge's numbers of each; returns the values and where the first one's numbers are.
    fn judged(&mut self, ts: &[Battle]) -> (Vec<f32>, u32) {
        let (k, base) = (self.judge.keeps(), self.kept.len());
        let v = self.judge.values_kept(ts, &mut self.kept);
        (v, if k > 0 && self.kept.len() == base + ts.len() * k && (base / k + ts.len()) < NONE_KEPT as usize { (base / k) as u32 } else { NONE_KEPT })
    }

    /// A position with given menus: every cell played once (the same dice for all, so that cells differ by the choices) and solved.
    fn fill(&mut self, b: Battle, a: [Vec<Choice>; 2], prior: [Vec<f32>; 2], iters: usize) -> Node { self.fill_by(b, a, prior, iters, None).unwrap() }
    /// `fill` that gives up (None) when `hard` passes: the cells are then judged in batches of 64 with a look at the clock before each.
    fn fill_by(&mut self, b: Battle, a: [Vec<Choice>; 2], prior: [Vec<f32>; 2], iters: usize, hard: Option<Instant>) -> Option<Node> {
        let (n, k) = (a[0].len(), a[1].len());
        let seed = self.r.next_u64();
        let mut m = Vec::with_capacity(n * k);
        let mut cells = Vec::with_capacity(n * k);
        let mut ts = Vec::with_capacity(n * k);
        for i in 0..n { for j in 0..k { ts.push(self.play(&b, [a[0][i], a[1][j]], seed)) } }
        for c in ts.chunks(if hard.is_some() { 64 } else { ts.len().max(1) }) {
            if late(hard) { return None; }
            let (vs, h0) = self.judged(c);
            for (q, v) in vs.into_iter().enumerate() { m.push(v); cells.push(vec![Samp { v, node: LEAF, seed, n: 0, h: if h0 == NONE_KEPT { h0 } else { h0 + q as u32 } }]); }
        }
        // regrets start at the priors, so that ties and noise fall their way
        let mut reg = [prior[0].iter().map(|p| p * 0.1).collect::<Vec<f32>>(), prior[1].iter().map(|p| p * 0.1).collect::<Vec<f32>>()];
        let mut mix = [vec![0.0; n], vec![0.0; k]];
        let v = if self.p.anchor > 0.0 { solve_anc(&m, n, k, &mut reg, &mut mix, iters, &prior, self.p.anchor) } else if self.p.alt > 0.0 { solve_alt(&m, n, k, &mut reg, &mut mix, (iters as f32 * self.p.alt) as usize) } else { solve(&m, n, k, &mut reg, &mut mix, iters) };
        Some(Node { b, a, prior, m, cells, vis: vec![0; n * k], reg, mix, v })
    }
    fn expand(&mut self, b: Battle, h: u32) -> u32 {
        let s = if h == NONE_KEPT { self.judge.see(&b, true) } else { let k = self.judge.keeps(); self.judge.see_kept(&b, &self.kept[h as usize * k..(h as usize + 1) * k]) };
        let k = self.p.inner;
        let (a0, p0) = cut(&s.legal[0], &s.prior[0], k, 0, &mut self.r);
        let (a1, p1) = cut(&s.legal[1], &s.prior[1], k, 0, &mut self.r);
        let n = self.fill(b, [a0, a1], [p0, p1], 60);
        self.nodes.push(n);
        self.nodes.len() as u32 - 1
    }
    fn pick(&mut self, mix: &[Vec<f32>; 2], prior: &[Vec<f32>; 2]) -> (usize, usize) {
        let u = self.r.next_f64() as f32;
        let e = self.p.explore;
        let off = [u < e / 2.0, u >= e / 2.0 && u < e];
        let mut go = |s: usize| if off[s] { if self.r.random(2) == 0 { draw(&prior[s], &mut self.r) } else { self.r.random(mix[s].len() as u32) as usize } } else { draw(&mix[s], &mut self.r) };
        (go(0), go(1))
    }
    /// One step in a cell: perhaps a new sample of chance, then the least visited sample grows. Returns the cell's mean and the depth reached.
    fn grow_cell(&mut self, b: &Battle, c: [Choice; 2], cell: &mut Vec<Samp>, vis: &mut u32, depth: usize) -> (f32, usize) {
        *vis += 1;
        let want = ((self.p.widen * (*vis as f32).sqrt()).ceil() as usize).max(1);
        if cell.len() < want {
            let seed = self.r.next_u64();
            let t = self.play(b, c, seed);
            let (v, h) = if t.ended { (terminal(&t), NONE_KEPT) } else { let (v, h) = self.judged(std::slice::from_ref(&t)); (v[0], h) };
            cell.push(Samp { v, node: LEAF, seed, n: 0, h });
        }
        let i = (0..cell.len()).min_by_key(|&i| cell[i].n).unwrap();
        cell[i].n += 1;
        let mut deep = 0;
        if cell[i].node == LEAF {
            let t = self.play(b, c, cell[i].seed);
            if !t.ended && depth < self.p.depth { let n = self.expand(t, cell[i].h); cell[i].node = n; cell[i].v = self.nodes[n as usize].v; deep = 1; }
        } else {
            deep = 1 + self.grow(cell[i].node, depth + 1);
            cell[i].v = self.nodes[cell[i].node as usize].v;
        }
        (cell.iter().map(|s| s.v).sum::<f32>() / cell.len() as f32, deep)
    }
    fn grow(&mut self, n: u32, depth: usize) -> usize {
        let n = n as usize;
        let (mix, prior) = (self.nodes[n].mix.clone(), self.nodes[n].prior.clone());
        let (i, j) = self.pick(&mix, &prior);
        let k = self.nodes[n].a[1].len();
        let q = i * k + j;
        let (b, c) = (self.nodes[n].b, [self.nodes[n].a[0][i], self.nodes[n].a[1][j]]);
        let mut cell = std::mem::take(&mut self.nodes[n].cells[q]);
        let mut vis = self.nodes[n].vis[q];
        let (v, d) = self.grow_cell(&b, c, &mut cell, &mut vis, depth);
        let (alt, anc) = (self.p.alt, self.p.anchor);
        let nd = &mut self.nodes[n];
        nd.cells[q] = cell; nd.vis[q] = vis; nd.m[q] = v;
        for s in 0..2 { for r in nd.reg[s].iter_mut() { *r *= 0.5 } }
        let rows = nd.a[0].len();
        nd.v = if anc > 0.0 { solve_anc(&nd.m, rows, k, &mut nd.reg, &mut nd.mix, 30, &prior, anc) } else if alt > 0.0 { solve_alt(&nd.m, rows, k, &mut nd.reg, &mut nd.mix, (30.0 * alt) as usize) } else { solve(&nd.m, rows, k, &mut nd.reg, &mut nd.mix, 30) };
        d
    }

    /// Searches for side `me` over weighted worlds that differ only in what `me` can't see. `allowed`: which of our choices may be played.
    pub fn run(&mut self, worlds: &[(f32, Battle)], me: usize, allowed: Option<&dyn Fn(&Choice) -> bool>) -> Found {
        let t0 = Instant::now();
        let hard = self.deadline;
        let end = hard.map_or(t0 + self.p.time, |d| d.min(t0 + self.p.time));
        let foe = 1 - me;
        // our menu: the priors' average over the worlds, on the choices legal in all of them (with a deadline: over the worlds there is time to look at)
        let mut seen: Vec<Seen> = vec![];
        for w in worlds { if !seen.is_empty() && late(hard) { break; } seen.push(self.judge.see(&w.1, true)) }
        let worlds = &worlds[..seen.len()];
        let tot: f32 = worlds.iter().map(|w| w.0).sum();
        let mut mine: Vec<Choice> = seen[0].legal[me].iter().filter(|c| allowed.map_or(true, |f| f(c))).copied().collect();
        if mine.is_empty() { mine = seen[0].legal[me].clone() }
        if seen.len() > 1 { let all: Vec<Choice> = mine.iter().filter(|c| seen[1..].iter().all(|s| s.legal[me].contains(c))).copied().collect(); if !all.is_empty() { mine = all } }
        let mut pm = vec![0f32; mine.len()];
        for (s, w) in seen.iter().zip(worlds) { for (i, c) in mine.iter().enumerate() { if let Some(q) = s.legal[me].iter().position(|x| x == c) { pm[i] += w.0 / tot * s.prior[me][q] } } }
        let (mine, pm) = cut(&mine, &pm, self.p.mine, self.p.extra, &mut self.r);
        let n = mine.len();
        let mut ws: Vec<(f32, Node)> = vec![];
        for (s, w) in seen.iter().zip(worlds) {
            let (o, po) = cut(&s.legal[foe], &s.prior[foe], self.p.theirs, self.p.extra, &mut self.r);
            let (a, pr) = if me == 0 { ([mine.clone(), o], [pm.clone(), po]) } else { ([o, mine.clone()], [po, pm.clone()]) };
            match self.fill_by(w.1, a, pr, 1, hard) { Some(mut nd) => {
                // further samples of chance of every cell: the root's table is then a mean over `base` rolls of the dice instead of one
                for _ in 1..self.p.base {
                    if late(hard) { break; }
                    let seed = self.r.next_u64();
                    let (rows, cols) = (nd.a[0].len(), nd.a[1].len());
                    let mut ts = Vec::with_capacity(rows * cols);
                    for i in 0..rows { for j in 0..cols { ts.push(self.play(&nd.b, [nd.a[0][i], nd.a[1][j]], seed)) } }
                    let (vs, h0) = self.judged(&ts);
                    for (q, v) in vs.into_iter().enumerate() { nd.cells[q].push(Samp { v, node: LEAF, seed, n: 0, h: if h0 == NONE_KEPT { h0 } else { h0 + q as u32 } }); nd.m[q] = nd.cells[q].iter().map(|s| s.v).sum::<f32>() / nd.cells[q].len() as f32; }
                }
                ws.push((w.0, nd)) }, None => break }
        }
        if ws.is_empty() {
            // the deadline came before one world's table was judged: the priors are the answer
            let v = if me == 0 { seen[0].value } else { 1.0 - seen[0].value };
            self.nodes.clear(); self.kept.clear();
            return Found { mix: mine.iter().copied().zip(pm.iter().copied()).collect(), theirs: vec![], value: v, each: vec![v; n], steps: 0, depth: 0.0, evals: self.judge.count(), worlds: 0, gap: t0.elapsed() };
        }
        let worlds = &worlds[..ws.len()];
        seen.truncate(ws.len());
        let tw: f32 = ws.iter().map(|x| x.0).sum();
        for x in ws.iter_mut() { x.0 /= tw }
        // the other side's play when it cannot see our sets: its strategies in the games it may imagine, averaged
        let mut model: Vec<Option<Vec<f32>>> = vec![None; ws.len()];
        if self.trust > 0.0 && !self.blind.is_empty() {
            let blind = std::mem::take(&mut self.blind);
            for (z, alts) in blind.iter().enumerate().take(ws.len()) {
                let o = ws[z].1.a[foe].clone();
                let mut sum = vec![0f32; o.len()];
                let mut cnt = 0;
                for t in alts {
                    if late(hard) { break; }
                    let s = self.judge.see(t, true);
                    // its menu must be the world's; a position where that fails is not one it could imagine from here
                    if !o.iter().all(|c| s.legal[foe].contains(c)) { continue; }
                    let po: Vec<f32> = o.iter().map(|c| s.prior[foe][s.legal[foe].iter().position(|x| x == c).unwrap()]).collect();
                    let (m2, p2) = cut(&s.legal[me], &s.prior[me], self.p.mine.min(8), 0, &mut self.r);
                    let (a, pr) = if me == 0 { ([m2, o.clone()], [p2, po]) } else { ([o.clone(), m2], [po, p2]) };
                    let nd = self.fill(*t, a, pr, 120);
                    for (x, y) in sum.iter_mut().zip(&nd.mix[foe]) { *x += y }
                    cnt += 1;
                }
                if cnt > 0 { for x in sum.iter_mut() { *x /= cnt as f32 } model[z] = Some(sum); }
            }
            self.blind = blind;
        }
        let mut trust = self.trust;
        // this opponent's habits: the network's probabilities of its choices, tilted; mixed with the blind guess where both exist
        if let Some(h) = self.habit.clone() {
            let th = h.trust(self.cap);
            if th > 0.0 {
                for (z, w) in worlds.iter().enumerate() {
                    let (legal, of) = crate::habit::facts(&w.1, foe);
                    if legal != seen[z].legal[foe] { continue; }
                    let q = h.probs(&seen[z].prior[foe], &of);
                    let o = &ws[z].1.a[foe];
                    let mut m: Vec<f32> = o.iter().map(|c| q[legal.iter().position(|x| x == c).unwrap()]).collect();
                    let t: f32 = m.iter().sum::<f32>().max(1e-9);
                    for x in m.iter_mut() { *x /= t }
                    model[z] = Some(match model[z].take() { Some(bl) if trust > 0.0 => bl.iter().zip(&m).map(|(a, b)| (trust * a + th * b) / (trust + th)).collect(), _ => m });
                }
                trust = (trust + th).min(self.cap.max(self.trust));
            }
        }
        // lean: with nothing better known of this opponent, part of it plays as the network's first guess says a player would
        if self.p.lean > 0.0 {
            for z in 0..ws.len() {
                if model[z].is_some() { continue; }
                let o = &ws[z].1.a[foe];
                let mut m: Vec<f32> = o.iter().map(|c| seen[z].legal[foe].iter().position(|x| x == c).map_or(0.0, |i| seen[z].prior[foe][i])).collect();
                let t: f32 = m.iter().sum::<f32>().max(1e-9);
                for x in m.iter_mut() { *x /= t }
                model[z] = Some(m);
            }
            trust = trust.max(self.p.lean);
        }
        let mut reg: Vec<f32> = pm.iter().map(|p| p * 0.1).collect();
        let mut mix = vec![1.0 / n as f32; n];
        let ts = Instant::now();
        let mut v = solve_worlds(&mut ws, me, &mut reg, &mut mix, 300, &model, trust, self.p.ralt, self.p.anchor);
        // with a deadline the growth ends early enough for the last solve, which is this one again: twice what it took just now
        let room = if hard.is_some() { ts.elapsed() * 2 + Duration::from_micros(300) } else { Duration::ZERO };
        let (mut last, mut gap) = (Instant::now(), Duration::ZERO);
        let (mut steps, mut deep) = (0usize, 0usize);
        let alone = n == 1 && self.p.steps == 0;
        let wt: Vec<f32> = ws.iter().map(|x| x.0).collect();
        while !alone && (self.p.steps == 0 || steps < self.p.steps) {
            if hard.is_some() {
                let now = Instant::now();
                gap = gap.max(now - last); last = now;
                if now + room >= end { break; }
            } else if steps % 4 == 0 && t0.elapsed() >= self.p.time { break; }
            steps += 1;
            let z = draw(&wt, &mut self.r);
            let (mut i, mut j) = { let (m, p) = (ws[z].1.mix.clone(), ws[z].1.prior.clone()); self.pick(&m, &p) };
            if self.p.voi > 0.0 || self.p.halve > 0 {
                let done = if self.p.steps > 0 { steps as f32 / self.p.steps as f32 } else { t0.elapsed().as_secs_f32() / (end - t0).as_secs_f32().max(1e-6) };
                let mut a = usize::MAX;
                if self.p.halve > 0 && done > 0.5 && n > 2 {
                    let keep = if done > 0.75 { 2 } else { 4.min(n) };
                    let mut o: Vec<usize> = (0..n).collect();
                    o.sort_by(|x, y| mix[*y].partial_cmp(&mix[*x]).unwrap_or(std::cmp::Ordering::Equal));
                    let w: Vec<f32> = o[..keep].iter().map(|&x| mix[x] + 0.05).collect();
                    a = o[draw(&w, &mut self.r)];
                } else if self.p.voi > 0.0 && self.r.random(2) == 0 {
                    let nd = &ws[z].1;
                    let kf = nd.a[foe].len();
                    let ev: Vec<f32> = (0..n).map(|a| (0..kf).map(|b| nd.mix[foe][b] * if me == 0 { nd.m[a * kf + b] } else { 1.0 - nd.m[b * n + a] }).sum()).collect();
                    let best = ev.iter().cloned().fold(f32::MIN, f32::max);
                    let w: Vec<f32> = ev.iter().map(|e| ((e - best) / self.p.voi).exp()).collect();
                    a = draw(&w, &mut self.r);
                }
                if a != usize::MAX { if me == 0 { i = a } else { j = a } }
            }
            let nd = &mut ws[z].1;
            let q = i * nd.a[1].len() + j;
            let (b, c) = (nd.b, [nd.a[0][i], nd.a[1][j]]);
            let mut cell = std::mem::take(&mut nd.cells[q]);
            let mut vis = nd.vis[q];
            let (x, d) = self.grow_cell(&b, c, &mut cell, &mut vis, 0);
            deep += d;
            let nd = &mut ws[z].1;
            nd.cells[q] = cell; nd.vis[q] = vis; nd.m[q] = x;
            if steps % 8 == 0 {
                for r in reg.iter_mut() { *r *= 0.5 }
                for y in ws.iter_mut() { for r in y.1.reg[foe].iter_mut() { *r *= 0.5 } }
                v = solve_worlds(&mut ws, me, &mut reg, &mut mix, 60, &model, trust, self.p.ralt, self.p.anchor);
            }
        }
        if steps > 0 {
            for r in reg.iter_mut() { *r *= 0.2 }
            for y in ws.iter_mut() { for r in y.1.reg[foe].iter_mut() { *r *= 0.2 } }
            v = solve_worlds(&mut ws, me, &mut reg, &mut mix, 300, &model, trust, self.p.ralt, self.p.anchor);
        }
        if self.p.mode > 0.0 {
            for z in 0..ws.len() {
                if model[z].is_some() { continue; }
                let mut m: Vec<f32> = ws[z].1.mix[foe].iter().map(|x| x.max(0.0).powf(self.p.mpow)).collect();
                let t: f32 = m.iter().sum::<f32>().max(1e-9);
                for x in m.iter_mut() { *x /= t }
                model[z] = Some(m);
            }
            for r in reg.iter_mut() { *r *= 0.2 }
            for y in ws.iter_mut() { for r in y.1.reg[foe].iter_mut() { *r *= 0.2 } }
            v = solve_worlds(&mut ws, me, &mut reg, &mut mix, 300, &model, trust.max(self.p.mode), self.p.ralt, self.p.anchor);
        }
        let cell = |nd: &Node, i: usize, j: usize| if me == 0 { nd.m[i * nd.a[1].len() + j] } else { 1.0 - nd.m[j * n + i] };
        let each = (0..n).map(|i| ws.iter().map(|(p, nd)| p * (0..nd.a[foe].len()).map(|j| nd.mix[foe][j] * cell(nd, i, j)).sum::<f32>()).sum()).collect();
        let out = Found { mix: mine.iter().copied().zip(mix.iter().copied()).collect(), theirs: ws.iter().map(|(_, nd)| nd.a[foe].iter().copied().zip(nd.mix[foe].iter().copied()).collect()).collect(),
            value: if me == 0 { v } else { 1.0 - v }, each, steps, depth: deep as f32 / steps.max(1) as f32, evals: self.judge.count(), worlds: ws.len(), gap };
        self.nodes.clear();
        self.kept.clear();
        out
    }
}

/// `p.runs` independent searches of the same position that share the steps (or the time), their strategies, values and counts
/// averaged: the answer then rests on several trees whose mistakes differ. One run: the plain search.
pub fn run_many(judge: &mut dyn Judge, p: &Params, seed: u64, worlds: &[(f32, Battle)], me: usize, allowed: Option<&dyn Fn(&Choice) -> bool>) -> Found {
    let k = p.runs.max(1);
    let mut q = p.clone(); q.runs = 1;
    if k > 1 { q.steps = p.steps / k; q.time = p.time / k as u32; if p.steps > 0 { q.steps = q.steps.max(1); q.time = p.time } }
    let mut r = Xoshiro::new(seed);
    let mut out: Option<Found> = None;
    for z in 0..k {
        let f = Search::new(judge, q.clone(), if k == 1 { seed } else { r.next_u64() }).run(worlds, me, allowed);
        match out.as_mut() {
            None => out = Some(f),
            Some(o) => {
                // the menus come from the first guesses alone, so the runs' choices are the same; weights by position, checked by choice
                if o.mix.len() == f.mix.len() && o.mix.iter().zip(&f.mix).all(|(a, b)| a.0 == b.0) {
                    let w = 1.0 / (z + 1) as f32;
                    for (a, b) in o.mix.iter_mut().zip(&f.mix) { a.1 += (b.1 - a.1) * w }
                    for (a, b) in o.each.iter_mut().zip(&f.each) { *a += (b - *a) * w }
                    o.value += (f.value - o.value) * w; o.depth += (f.depth - o.depth) * w;
                }
                o.steps += f.steps; o.evals = f.evals;
            }
        }
    }
    out.unwrap()
}

/// Several games (worlds with weights) in which side `me` must play one strategy. Leaves the strategies in the nodes and returns side 0's value.
fn solve_worlds(ws: &mut [(f32, Node)], me: usize, reg: &mut [f32], mix: &mut [f32], iters: usize, model: &[Option<Vec<f32>>], trust: f32, alt: f32, anc: f32) -> f32 {
    // our first guesses are the same in every world
    let pm: Vec<f32> = if anc > 0.0 { ws[0].1.prior[me].clone() } else { vec![] };
    let iters = if alt > 0.0 { ((iters as f32 * alt) as usize).max(1) } else { iters };
    let n = reg.len();
    let foe = 1 - me;
    let sign = if me == 0 { 1.0 } else { -1.0 };
    // each game with our choices as rows, as side 0's value
    let ms: Vec<Vec<f32>> = ws.iter().map(|z| { let k = z.1.a[foe].len(); if me == 0 { z.1.m.clone() } else { let mut t = vec![0.0; n * k]; for i in 0..n { for j in 0..k { t[i * k + j] = z.1.m[j * n + i] } } t } }).collect();
    let (mut x, mut sx, mut u) = (vec![0f32; n], vec![0f32; n], vec![0f32; n]);
    let mut ys: Vec<Vec<f32>> = ws.iter().map(|z| vec![0.0; z.1.a[foe].len()]).collect();
    let mut sy = ys.clone();
    for t in 0..iters {
        strategy(reg, &mut x);
        u.fill(0.0);
        for (q, z) in ws.iter_mut().enumerate() {
            let k = z.1.a[foe].len();
            let (m, y) = (&ms[q], &mut ys[q]);
            strategy(&z.1.reg[foe], y);
            let mut uy = vec![0f32; k];
            for i in 0..n { if x[i] > 0.0 { let r = &m[i * k..(i + 1) * k]; for j in 0..k { uy[j] += x[i] * r[j] } } }
            let v: f32 = uy.iter().zip(y.iter()).map(|(a, b)| a * b).sum();
            // the other side wants side 0's value low when we are side 0, high when we are side 1
            if anc > 0.0 {
                let g: Vec<f32> = (0..k).map(|j| -sign * uy[j] + pull(anc, z.1.prior[foe][j], y[j])).collect();
                let vg: f32 = g.iter().zip(y.iter()).map(|(a, b)| a * b).sum();
                let r = &mut z.1.reg[foe];
                for j in 0..k { r[j] = (r[j] + g[j] - vg).max(0.0) }
            } else {
            let r = &mut z.1.reg[foe];
            for j in 0..k { r[j] = (r[j] - sign * (uy[j] - v)).max(0.0) }
            }
            let r = &mut z.1.reg[foe];
            // in turn: what we answer is its strategy after this round's lesson, not before
            if alt > 0.0 { strategy(r, y) }
            // what we meet in this world: the answering opponent, and with `trust` the one who cannot see our sets
            let (wa, md) = match &model[q] { Some(md) => (1.0 - trust, Some(md)), None => (1.0, None) };
            for i in 0..n {
                let r = &m[i * k..(i + 1) * k];
                u[i] += z.0 * wa * r.iter().zip(y.iter()).map(|(a, b)| a * b).sum::<f32>();
                if let Some(md) = md { u[i] += z.0 * trust * r.iter().zip(md.iter()).map(|(a, b)| a * b).sum::<f32>() }
            }
            for j in 0..k { sy[q][j] += (t + 1) as f32 * y[j] }
        }
        if anc > 0.0 {
            let g: Vec<f32> = (0..n).map(|i| sign * u[i] + pull(anc, pm[i], x[i])).collect();
            let vg: f32 = g.iter().zip(&x).map(|(a, b)| a * b).sum();
            for i in 0..n { reg[i] = (reg[i] + g[i] - vg).max(0.0); sx[i] += (t + 1) as f32 * x[i] }
            continue;
        }
        let v: f32 = u.iter().zip(&x).map(|(a, b)| a * b).sum();
        for i in 0..n { reg[i] = (reg[i] + sign * (u[i] - v)).max(0.0); sx[i] += (t + 1) as f32 * x[i] }
    }
    let tot = (iters * (iters + 1)) as f32 / 2.0;
    for i in 0..n { mix[i] = sx[i] / tot }
    let mut v = 0.0;
    for (q, z) in ws.iter_mut().enumerate() {
        let k = z.1.a[foe].len();
        for j in 0..k { z.1.mix[foe][j] = sy[q][j] / tot }
        z.1.mix[me].copy_from_slice(mix);
        // from here on the other side's strategy in the node is what we expect to meet
        if let Some(md) = &model[q] { for j in 0..k { z.1.mix[foe][j] = (1.0 - trust) * z.1.mix[foe][j] + trust * md[j] } }
        for i in 0..n { v += z.0 * mix[i] * ms[q][i * k..(i + 1) * k].iter().zip(&z.1.mix[foe]).map(|(a, b)| a * b).sum::<f32>() }
    }
    v
}

/// `take_with` drawing by value as well: with `near` > 0 only choices whose win chance against the other side's strategy (`each`)
/// is within `near` of the best choice's stay, and the likeliest always stays. In an exact equilibrium every choice the strategy
/// uses is worth the same, so one that is worth less is there by noise.
pub fn take_near(mix: &[(Choice, f32)], each: &[f32], floor: f32, rel: f32, sharp: f32, near: f32, r: &mut Xoshiro) -> Choice {
    if near <= 0.0 || each.len() != mix.len() { return take_with(mix, floor, rel, sharp, r); }
    let best = each.iter().copied().fold(f32::MIN, f32::max);
    let top = (0..mix.len()).max_by(|&a, &b| mix[a].1.total_cmp(&mix[b].1)).unwrap();
    let kept: Vec<(Choice, f32)> = mix.iter().enumerate().map(|(i, x)| (x.0, if i == top || each[i] >= best - near { x.1 } else { 0.0 })).collect();
    take_with(&kept, floor, rel, sharp, r)
}

/// `take` with two more ways to keep the draw off weakly held choices: only those with at least `rel` times the likeliest's
/// share stay, and the shares that stay are raised to the power `sharp` (1: as they are).
pub fn take_with(mix: &[(Choice, f32)], floor: f32, rel: f32, sharp: f32, r: &mut Xoshiro) -> Choice {
    let top = mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
    if floor >= 1.0 || rel >= 1.0 { return top.0; }
    let l: Vec<f32> = mix.iter().map(|x| if x.1 >= floor.min(top.1) && x.1 >= rel * top.1 { if sharp == 1.0 { x.1 } else { (x.1 / top.1).powf(sharp) } } else { 0.0 }).collect();
    mix[draw(&l, r)].0
}

/// The choice to play from a strategy: its likeliest (`floor` ≥ 1), or drawn from those with at least `floor`.
pub fn take(mix: &[(Choice, f32)], floor: f32, r: &mut Xoshiro) -> Choice {
    let top = mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
    if floor >= 1.0 { return top.0; }
    let l: Vec<f32> = mix.iter().map(|x| if x.1 >= floor.min(top.1) { x.1 } else { 0.0 }).collect();
    mix[draw(&l, r)].0
}
