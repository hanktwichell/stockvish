//! The search. Both sides choose at once, so every node is a matrix game over the two sides' likeliest joint choices
//! (the policy's menu), solved by regret matching. A cell holds samples of the turn's chance; a sample's value is the
//! network's until the tree grows below it, then its own game's. Growth goes where the current strategies go, with a
//! share for each side's alternatives, and the values are carried back up after each step.
//!
//! At the root the opponent's hidden sets are several weighted worlds: one strategy of ours across all of them, one
//! of theirs in each.
use crate::net::*;
use std::time::Duration;
use vgc::clock::Instant;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::human::Openings;
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::sim::Ctx;
use vgc::state::*;

#[derive(Clone, Debug)]
pub struct Params {
    /// Menus: ours and theirs at the root, both inside the tree.
    pub mine: usize,
    pub theirs: usize,
    pub inner: usize,
    pub time: Duration,
    /// Stop after this many growth steps (0: only the clock).
    pub steps: usize,
    /// Share of growth steps that look at one side's alternatives.
    pub explore: f32,
    /// Chance samples of a cell visited n times: `widen`·√n.
    pub widen: f32,
    /// Regret-matching rounds of a new node, a revisited one, and the root.
    pub iters: [usize; 3],
    /// Random legal choices added to each root menu (self-play, so that the policy can learn what it leaves out).
    pub extra: usize,
    /// Samples of every root cell before the tree grows.
    pub base: usize,
    pub depth: usize,
    pub oracle: bool,
    /// The weights of the opponent's types (see `Search::people`): like a person; like an engine that expects people;
    /// like a strong player who is not exact (our own policy). The rest is best play. All zero: best play from both.
    pub types: [f32; 3],
    /// How sharply the engine type picks what it thinks best (win chance).
    pub temp: f32,
    /// How much the engine type also keeps to what our policy finds likely (a power of it).
    pub sway: f32,
    /// Team preview: how far to expect inexact picks (0: the game's solution).
    pub plean: f32,
    /// Team preview: what a search finds out also moves the plans like the one searched.
    pub learn: bool,
    /// Team preview: how far to expect what ladder opponents pick (see `habit`), before earlier games against this one.
    pub wont: f32,
    /// Team preview: how many earlier games count as much as our own idea of their pick, and how far to expect it at most.
    pub pgames: f32,
    pub pmost: f32,
    /// Team preview: at most this many searches (0: until the time is up), to test at another machine's speed.
    pub pn: usize,
    /// The second opinion (`Search::top`): its share in a position's value (0: none), whether it corrects what the battle
    /// network thought of the position instead (then the share is of the correction), after how many visits the share is
    /// halved (0: never), and down to which depth it is asked.
    pub tw: f32,
    pub tc: bool,
    pub tk: f32,
    pub td: usize,
    /// Whether it also writes the menus where it is asked.
    pub tm: bool,
    /// What growing some outcomes of a node taught about the network's error there also moves its outcomes not grown yet:
    /// the share of that (0: none), and how many grown cells count as much as the guess that there is no error.
    pub sib: f32,
    pub sk: f32,
}
impl Default for Params {
    fn default() -> Self { Params { mine: 24, theirs: 16, inner: 6, time: Duration::from_millis(1000), steps: 0, explore: 0.5, widen: 1.0, iters: [120, 40, 200], extra: 0, base: 1, depth: 8, oracle: false, types: [0.0; 3], temp: 0.05, sway: 0.5, plean: 0.0, learn: false, wont: 0.0, pgames: 12.0, pmost: 0.75, pn: 0, tw: 0.0, tc: false, tk: 0.0, td: 8, tm: true, sib: 0.0, sk: 2.0 } }
}

const LEAF: u32 = u32::MAX;
#[derive(Copy, Clone)]
struct Sample { v: f32, was: f32, node: u32, seed: u64, n: u32 }

pub struct Game { pub n: [usize; 2], pub m: Vec<f32>, pub reg: [Vec<f32>; 2], pub mix: [Vec<f32>; 2] }
impl Game { pub fn new(n: [usize; 2]) -> Game { Game { n, m: vec![0.0; n[0] * n[1]], reg: [vec![0.0; n[0]], vec![0.0; n[1]]], mix: [vec![1.0 / n[0] as f32; n[0]], vec![1.0 / n[1] as f32; n[1]]] } } }

struct Node { b: Battle, a: [Vec<Choice>; 2], prior: [Vec<f32>; 2], g: Game, cells: Vec<Vec<Sample>>, visits: Vec<u32>, v: f32, best: Vec<f32>, top: Option<(f32, f32)>, n: u32 }

/// Regret matching (the "plus" kind, later rounds weighing more) on a game side 0 wants high; warm-started from the
/// regrets in `g`. Returns the value under the average strategies, which it leaves in `g.mix`.
pub fn solve(g: &mut Game, iters: usize) -> f32 {
    let [n, k] = g.n;
    if n == 1 && k == 1 { return g.m[0]; }
    let mut x = vec![0f32; n]; let mut y = vec![0f32; k];
    let mut sx = vec![0f32; n]; let mut sy = vec![0f32; k];
    let mut ux = vec![0f32; n]; let mut uy = vec![0f32; k];
    for t in 0..iters {
        from_regrets(&g.reg[0], &mut x);
        uy.fill(0.0);
        for i in 0..n { if x[i] > 0.0 { let w = x[i]; for (u, m) in uy.iter_mut().zip(&g.m[i * k..(i + 1) * k]) { *u += w * m } } }
        // the column side answers, then the row side answers it
        from_regrets(&g.reg[1], &mut y);
        let v: f32 = uy.iter().zip(&y).map(|(a, b)| a * b).sum();
        for j in 0..k { g.reg[1][j] = (g.reg[1][j] + v - uy[j]).max(0.0) }
        from_regrets(&g.reg[1], &mut y);
        for i in 0..n { ux[i] = g.m[i * k..(i + 1) * k].iter().zip(&y).map(|(a, b)| a * b).sum() }
        let v: f32 = ux.iter().zip(&x).map(|(a, b)| a * b).sum();
        for i in 0..n { g.reg[0][i] = (g.reg[0][i] + ux[i] - v).max(0.0) }
        let w = (t + 1) as f32;
        for i in 0..n { sx[i] += w * x[i] } for j in 0..k { sy[j] += w * y[j] }
    }
    let tot = (iters * (iters + 1)) as f32 / 2.0;
    for i in 0..n { g.mix[0][i] = sx[i] / tot } for j in 0..k { g.mix[1][j] = sy[j] / tot }
    let mut v = 0.0;
    for i in 0..n { let r: f32 = g.m[i * k..(i + 1) * k].iter().zip(&g.mix[1]).map(|(a, b)| a * b).sum(); v += r * g.mix[0][i] }
    v
}
#[inline]
fn from_regrets(r: &[f32], x: &mut [f32]) { let t: f32 = r.iter().sum(); if t > 1e-12 { for (a, b) in x.iter_mut().zip(r) { *a = b / t } } else { let u = 1.0 / x.len() as f32; x.fill(u) } }

/// Fills in a node's game with what its grown outcomes taught about the others: the network's error there, fitted as one
/// part for the whole node and one for each row and column (each held towards none by `k` cells' worth), is taken off the
/// outcomes that were only looked at. An error counts for more near even chances; the end of a game has none.
fn carry(g: &mut Game, cells: &[Vec<Sample>], share: f32, k: f32) {
    let [n, m] = g.n;
    let scale = |x: f32| 4.0 * x * (1.0 - x);
    let mut seen: Vec<(usize, usize, f32, f32)> = vec![];
    for (q, l) in cells.iter().enumerate() {
        let (mut e, mut h, mut c) = (0.0, 0.0, 0.0);
        for s in l { if s.node != LEAF { e += s.v - s.was; h += scale(s.was); c += 1.0 } }
        if c > 0.0 { seen.push((q / m, q % m, e / c, h / c)) }
    }
    if seen.is_empty() { return; }
    let fit = |it: &mut dyn Iterator<Item = (f32, f32)>| { let (mut a, mut b) = (0.0, k); for (e, h) in it { a += e * h; b += h * h } a / b.max(1e-6) };
    let all = fit(&mut seen.iter().map(|x| (x.2, x.3)));
    let row: Vec<f32> = (0..n).map(|i| fit(&mut seen.iter().filter(|x| x.0 == i).map(|x| (x.2 - all * x.3, x.3)))).collect();
    let col: Vec<f32> = (0..m).map(|j| fit(&mut seen.iter().filter(|x| x.1 == j).map(|x| (x.2 - (all + row[x.0]) * x.3, x.3)))).collect();
    for (q, l) in cells.iter().enumerate() {
        let d = share * (all + row[q / m] + col[q % m]);
        g.m[q] = l.iter().map(|s| if s.node == LEAF { (s.v + d * scale(s.v)).clamp(0.0, 1.0) } else { s.v }).sum::<f32>() / l.len() as f32;
    }
}

/// Several games (worlds with weights) in which side `me` must play one mix. Leaves the mixes in the games and
/// returns the value for side 0.
fn solve_worlds(w: &mut [(f32, Node)], me: usize, reg: &mut [f32], mix: &mut [f32], iters: usize, lean: f32, model: &[Vec<f32>]) -> f32 {
    let n = reg.len();
    let mut x = vec![0f32; n]; let mut sx = vec![0f32; n]; let mut u = vec![0f32; n];
    let sign = if me == 0 { 1.0 } else { -1.0 };
    let mut ys: Vec<Vec<f32>> = w.iter().map(|z| vec![0.0; z.1.g.n[1 - me]]).collect();
    let mut sy = ys.clone(); let mut so = ys.clone();
    // each game with our choices as rows
    let ms: Vec<Vec<f32>> = w.iter().map(|z| { let g = &z.1.g; let k = g.n[1 - me]; if me == 0 { g.m.clone() } else { let mut t = vec![0.0; n * k]; for i in 0..n { for j in 0..k { t[i * k + j] = g.m[j * n + i] } } t } }).collect();
    for t in 0..iters {
        from_regrets(reg, &mut x);
        u.fill(0.0);
        for (q, z) in w.iter_mut().enumerate() {
            let k = z.1.g.n[1 - me]; let m = &ms[q]; let y = &mut ys[q];
            let mut uy = vec![0f32; k];
            for i in 0..n { if x[i] > 0.0 { let c = x[i]; for (a, b) in uy.iter_mut().zip(&m[i * k..(i + 1) * k]) { *a += c * b } } }
            let r = &mut z.1.g.reg[1 - me];
            from_regrets(r, y);
            let v: f32 = uy.iter().zip(y.iter()).map(|(a, b)| a * b).sum();
            for j in 0..k { r[j] = (r[j] - sign * (uy[j] - v)).max(0.0) }
            from_regrets(r, y);
            for j in 0..k { so[q][j] += (t + 1) as f32 * y[j] }
            if lean > 0.0 { for (a, b) in y.iter_mut().zip(&model[q]) { *a = (1.0 - lean) * *a + lean * b } }
            for i in 0..n { u[i] += z.0 * m[i * k..(i + 1) * k].iter().zip(y.iter()).map(|(a, b)| a * b).sum::<f32>() }
            for j in 0..k { sy[q][j] += (t + 1) as f32 * y[j] }
        }
        let v: f32 = u.iter().zip(&x).map(|(a, b)| a * b).sum();
        for i in 0..n { reg[i] = (reg[i] + sign * (u[i] - v)).max(0.0); sx[i] += (t + 1) as f32 * x[i] }
    }
    let tot = (iters * (iters + 1)) as f32 / 2.0;
    for i in 0..n { mix[i] = sx[i] / tot }
    let mut v = 0.0;
    for (q, z) in w.iter_mut().enumerate() {
        let k = z.1.g.n[1 - me];
        for j in 0..k { z.1.g.mix[1 - me][j] = sy[q][j] / tot }
        z.1.best = so[q].iter().map(|x| x / tot).collect();
        z.1.g.mix[me].copy_from_slice(mix);
        for i in 0..n { v += z.0 * mix[i] * ms[q][i * k..(i + 1) * k].iter().zip(&z.1.g.mix[1 - me]).map(|(a, b)| a * b).sum::<f32>() }
    }
    v
}

/// The chances of `side`'s joint choices, moved by what each of its two did on the first turn of earlier games.
fn opened(o: &Openings, b: &Battle, side: usize, ch: &[Choice], p: &[f32]) -> Vec<f32> {
    let mut q = p.to_vec();
    for s in 0..2 {
        let mut opts: Vec<SlotChoice> = vec![]; let mut m: Vec<f32> = vec![];
        let at: Vec<usize> = ch.iter().zip(p).map(|(c, p)| { let i = opts.iter().position(|x| *x == c.slots[s]).unwrap_or_else(|| { opts.push(c.slots[s]); m.push(0.0); opts.len() - 1 }); m[i] += p; i }).collect();
        if opts.len() < 2 { continue; }
        let was = m.clone(); o.apply(b, Pos::new(side, s), &opts, &mut m);
        for (x, i) in q.iter_mut().zip(at) { *x *= m[i] / was[i].max(1e-9) }
    }
    norm(&mut q); q
}
fn norm(x: &mut [f32]) { let t: f32 = x.iter().sum(); for v in x.iter_mut() { *v /= t.max(1e-9) } }
fn draw(p: &[f32], r: &mut Xoshiro) -> usize { let mut u = r.next_f64() as f32 * p.iter().sum::<f32>(); for (i, x) in p.iter().enumerate() { u -= x; if u < 0.0 { return i; } } p.len() - 1 }

/// What to do with a position's value: the network, or a stand-in (Stage 1's tests).
pub trait Judge { fn value(&mut self, b: &Battle, st: &mut Store) -> f32; }

/// Stage 1's stand-in for a better evaluation: the mean of `k` games played out by the bare policy on both sides.
pub struct Playouts { pub net: &'static Net, pub k: usize, pub r: Xoshiro }
impl Judge for Playouts {
    fn value(&mut self, b: &Battle, st: &mut Store) -> f32 {
        let mut t = 0.0;
        for _ in 0..self.k {
            let mut x = *b; let mut n = 0;
            while !x.ended && n < 60 {
                n += 1;
                let l = [0, 1].map(|s| x.legal_choices(s, false));
                let z = self.net.see(&x, st);
                let c = [0, 1].map(|s| if l[s].len() == 1 { l[s][0] } else { let p = self.net.policy(&x, &z, st, s, &l[s]); l[s][draw(&p, &mut self.r)] });
                x.choose(&mut Ctx::new(&mut self.r), c);
            }
            t += match x.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
        }
        t / self.k as f32
    }
}
thread_local! {
    /// Stage 1's perfect prediction: the opponent's choice this turn, told to a searcher with `oracle` on.
    pub static HINT: std::cell::Cell<Option<Choice>> = const { std::cell::Cell::new(None) };
}

impl Params {
    /// A grown position's value with the second opinion in it: `top` is the better network's and the battle network's view.
    fn opinion(&self, v: f32, top: Option<(f32, f32)>, n: u32) -> f32 {
        let Some((t, was)) = top else { return v };
        let w = if self.tk > 0.0 { self.tw * self.tk / (self.tk + n as f32) } else { self.tw };
        if self.tc { (v + w * (t - was)).clamp(0.0, 1.0) } else { v + w * (t - v) }
    }
}
/// Both sides' likeliest choices by a network that has looked at the position, with their chances.
fn menus(net: &Net, st: &Store, z: &Seen, b: &Battle, k: [usize; 2], extra: usize, r: &mut Xoshiro) -> ([Vec<Choice>; 2], [Vec<f32>; 2]) {
    let mut a: [Vec<Choice>; 2] = Default::default(); let mut pr: [Vec<f32>; 2] = Default::default();
    for s in 0..2 {
        let ch = b.legal_choices(s, false);
        let p = net.policy(b, z, st, s, &ch);
        let mut ix: Vec<usize> = (0..ch.len()).collect();
        if ch.len() > k[s] { ix.select_nth_unstable_by(k[s] - 1, |&x, &y| p[y].total_cmp(&p[x])); }
        let mut rest = ix.split_off(k[s].min(ch.len()));
        for _ in 0..extra { if rest.is_empty() { break; } let j = r.random(rest.len() as u32) as usize; ix.push(rest.swap_remove(j)); }
        a[s] = ix.iter().map(|&i| ch[i]).collect(); pr[s] = ix.iter().map(|&i| p[i]).collect();
    }
    (a, pr)
}

pub struct Search<'a> {
    pub net: &'a Net,
    pub st: &'a mut Store,
    pub p: Params,
    pub r: Xoshiro,
    nodes: Vec<Node>,
    pub sims: u64,
    pub judge: Option<&'a mut dyn Judge>,
    /// How people play: a policy trained on human games, with its own cache. It gives two general types of opponent,
    /// neither fitted to anyone in particular: one that plays like people, and an engine that expects us to.
    pub people: Option<(&'a Net, &'a mut Store)>,
    /// What this opponent did on the first turn of earlier games.
    pub past: Option<&'a Openings>,
    /// Choices of ours to look at in any case (the app's wish to know what a play is worth).
    pub want: Vec<Choice>,
    /// A slower, better network for a second opinion on the positions the tree grows from, one look at each; the many
    /// outcomes below them stay with `net`.
    pub top: Option<(&'a Net, &'a mut Store)>,
}

pub struct Found {
    /// Our mix over our choices, and per world the opponent's.
    pub mix: Vec<(Choice, f32)>,
    pub theirs: Vec<Vec<(Choice, f32)>>,
    /// Win chance of the searching side.
    pub value: f32,
    /// Win chance of each of our choices against the opponent's mixes.
    pub each: Vec<f32>,
    pub sims: u64,
    pub steps: usize,
    pub depth: f32,
    /// Per world, each of the opponent's choices with its chance under every type: person, engine, strong, best play.
    pub types: Vec<Vec<(Choice, [f32; 4])>>,
    /// The first world's game as it stood at the end: win chance of the searching side, our choices by theirs.
    pub game: Vec<f32>,
}

impl<'a> Search<'a> {
    pub fn new(net: &'a Net, st: &'a mut Store, p: Params, seed: u64) -> Search<'a> { if st.full() { *st = Store::new() } Search { net, st, p, r: Xoshiro::new(seed), nodes: vec![], sims: 0, judge: None, people: None, past: None, want: vec![], top: None } }

    fn leaf(&mut self, b: &Battle) -> f32 {
        if b.ended { return match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }; }
        match self.judge.as_mut() { Some(j) => j.value(b, self.st), None => self.net.value(b, self.st) }
    }
    fn sample(&mut self, b: &Battle, c: [Choice; 2], seed: u64) -> (Battle, f32) {
        let mut t = *b;
        let mut g = Xoshiro::new(seed);
        t.choose(&mut Ctx::new(&mut g), c);
        self.sims += 1;
        let v = self.leaf(&t);
        (t, v)
    }
    fn menus(&mut self, b: &Battle, k: [usize; 2], extra: usize) -> ([Vec<Choice>; 2], [Vec<f32>; 2]) {
        let z = self.net.see(b, self.st);
        menus(self.net, self.st, &z, b, k, extra, &mut self.r)
    }
    fn fill(&mut self, b: Battle, a: [Vec<Choice>; 2], prior: [Vec<f32>; 2], base: usize) -> Node {
        let n = [a[0].len(), a[1].len()];
        let mut g = Game::new(n);
        let seeds: Vec<u64> = (0..base).map(|_| self.r.next_u64()).collect();
        let mut cells = Vec::with_capacity(n[0] * n[1]);
        if self.judge.is_some() {
            for i in 0..n[0] { for j in 0..n[1] { let l: Vec<Sample> = seeds.iter().map(|&seed| { let v = self.sample(&b, [a[0][i], a[1][j]], seed).1; Sample { v, was: v, node: LEAF, seed, n: 0 } }).collect(); cells.push(l); } }
        } else {
            // the network looks at a row's outcomes together
            let mut out: Vec<Battle> = Vec::with_capacity(n[1] * base);
            for i in 0..n[0] {
                out.clear();
                for j in 0..n[1] { for &seed in &seeds { let mut t = b; t.choose(&mut Ctx::new(&mut Xoshiro::new(seed)), [a[0][i], a[1][j]]); out.push(t); } }
                self.sims += out.len() as u64;
                let v = self.net.values(&out.iter().collect::<Vec<_>>(), self.st);
                for j in 0..n[1] { cells.push(seeds.iter().zip(&v[j * base..]).map(|(&seed, &v)| Sample { v, was: v, node: LEAF, seed, n: 0 }).collect()) }
            }
        }
        for (m, l) in g.m.iter_mut().zip(&cells) { *m = l.iter().map(|x: &Sample| x.v).sum::<f32>() / base as f32 }
        // start from the policy, so that ties and noise fall its way
        for s in 0..2 { for (r, p) in g.reg[s].iter_mut().zip(&prior[s]) { *r = p * 0.1 } }
        let visits = vec![0; n[0] * n[1]];
        Node { b, a, prior, g, cells, visits, v: 0.5, best: vec![], top: None, n: 0 }
    }
    /// `was`: what the battle network thought of the position.
    fn expand(&mut self, b: Battle, was: f32, depth: usize) -> u32 {
        let k = self.p.inner;
        let mut second = None;
        let (a, pr) = if self.top.is_some() && depth < self.p.td {
            let (net, st) = self.top.take().unwrap();
            if st.full() { *st = Store::new() }
            let z = net.see(&b, st);
            second = Some((1.0 / (1.0 + (-net.logit(&b, &z, 0)).exp()), was));
            let m = if self.p.tm { menus(net, st, &z, &b, [k, k], 0, &mut self.r) } else { self.menus(&b, [k, k], 0) };
            self.top = Some((net, st)); m
        } else { self.menus(&b, [k, k], 0) };
        let mut n = self.fill(b, a, pr, 1);
        n.top = second;
        n.v = solve(&mut n.g, self.p.iters[0]);
        n.v = self.p.opinion(n.v, n.top, 0);
        self.nodes.push(n);
        self.nodes.len() as u32 - 1
    }
    /// Which cell of a node to look at next.
    fn pick(&mut self, mix: &[Vec<f32>; 2], prior: &[Vec<f32>; 2]) -> (usize, usize) {
        let u = self.r.next_f64() as f32;
        let e = self.p.explore;
        let (o0, o1) = (u < e / 2.0, u >= e / 2.0 && u < e);
        let mut go = |s: usize, off: bool| if off { if self.r.random(2) == 0 { draw(&prior[s], &mut self.r) } else { self.r.random(mix[s].len() as u32) as usize } } else { draw(&mix[s], &mut self.r) };
        (go(0, o0), go(1, o1))
    }
    /// One growth step in a cell; returns its new mean and how deep it went.
    fn grow_cell(&mut self, b: &Battle, c: [Choice; 2], cell: &mut Vec<Sample>, visits: &mut u32, depth: usize) -> (f32, usize) {
        *visits += 1;
        let want = ((self.p.widen * (*visits as f32).sqrt()).ceil() as usize).max(1);
        let mut deep = 0;
        if cell.len() < want {
            let seed = self.r.next_u64();
            let (_, v) = self.sample(b, c, seed);
            cell.push(Sample { v, was: v, node: LEAF, seed, n: 0 });
        }
        {
            let i = (0..cell.len()).min_by_key(|&i| cell[i].n).unwrap();
            cell[i].n += 1;
            if cell[i].node == LEAF {
                let mut t = *b; let mut g = Xoshiro::new(cell[i].seed);
                t.choose(&mut Ctx::new(&mut g), c);
                if !t.ended && depth < self.p.depth { let n = self.expand(t, cell[i].v, depth); cell[i].node = n; cell[i].v = self.nodes[n as usize].v; deep = 1; }
            } else { deep = 1 + self.grow(cell[i].node, depth + 1); cell[i].v = self.nodes[cell[i].node as usize].v; }
        }
        (cell.iter().map(|s| s.v).sum::<f32>() / cell.len() as f32, deep)
    }
    fn grow(&mut self, n: u32, depth: usize) -> usize {
        let n = n as usize;
        let (mix, prior) = (self.nodes[n].g.mix.clone(), self.nodes[n].prior.clone());
        let (i, j) = self.pick(&mix, &prior);
        let k = self.nodes[n].g.n[1]; let q = i * k + j;
        let b = self.nodes[n].b; let c = [self.nodes[n].a[0][i], self.nodes[n].a[1][j]];
        let mut cell = std::mem::take(&mut self.nodes[n].cells[q]); let mut vis = self.nodes[n].visits[q];
        let (v, d) = self.grow_cell(&b, c, &mut cell, &mut vis, depth);
        let it = self.p.iters[1];
        let nd = &mut self.nodes[n];
        nd.cells[q] = cell; nd.visits[q] = vis; nd.g.m[q] = v;
        if self.p.sib > 0.0 { carry(&mut nd.g, &nd.cells, self.p.sib, self.p.sk) }
        for s in 0..2 { for r in nd.g.reg[s].iter_mut() { *r *= 0.5 } }
        nd.n += 1;
        let v = solve(&mut nd.g, it);
        nd.v = self.p.opinion(v, nd.top, nd.n);
        d
    }

    /// Searches for `me` over weighted worlds (its own side alike in all). `allowed`: which of our choices may be played.
    pub fn run(&mut self, worlds: &[(f32, Battle)], me: usize, allowed: Option<&dyn Fn(&Choice) -> bool>) -> Found {
        let t0 = Instant::now();
        let tot: f32 = worlds.iter().map(|w| w.0).sum();
        // our menu: the policy's average over the worlds
        let ok = |c: &Choice| allowed.map_or(true, |f| f(c));
        let mut mine: Vec<Choice> = worlds[0].1.legal_choices(me, false).into_iter().filter(|c| ok(c)).collect();
        if mine.is_empty() { mine = worlds[0].1.legal_choices(me, false) }
        if worlds.len() > 1 { let ls: Vec<Vec<Choice>> = worlds[1..].iter().map(|w| w.1.legal_choices(me, false)).collect(); let all: Vec<Choice> = mine.iter().filter(|c| ls.iter().all(|l| l.contains(c))).copied().collect(); if !all.is_empty() { mine = all } }
        let mut pm = vec![0f32; mine.len()];
        let mut opp: Vec<(Vec<Choice>, Vec<f32>)> = vec![]; let mut person: Vec<Vec<f32>> = vec![]; let mut strong: Vec<Vec<f32>> = vec![]; let mut ours = vec![0f32; mine.len()];
        let ty = if self.people.is_some() { self.p.types } else { [0.0; 3] }; let known = self.people.is_some();
        // on turn 1, an opponent met with these leads before is expected to open as it did then, the more the oftener
        let met = self.past.filter(|_| worlds[0].1.turn == 1).map_or(0, |o| o.seen(&worlds[0].1, 1 - me)); let mut told: Vec<Vec<f32>> = vec![];
        let tys = ty[0] + ty[1] + ty[2];
        let lean = if met > 0 { (0.9 * met as f32 / (met as f32 + 8.0)).max(tys) } else { tys };
        for (w, b) in worlds {
            let ch = b.legal_choices(1 - me, false);
            let (q, mut p) = match self.top.as_mut().filter(|_| self.p.tm) {
                Some((net, st)) => { if st.full() { **st = Store::new() } let z = net.see(b, st); (net.policy(b, &z, st, me, &mine), net.policy(b, &z, st, 1 - me, &ch)) }
                None => { let z = self.net.see(b, self.st); (self.net.policy(b, &z, self.st, me, &mine), self.net.policy(b, &z, self.st, 1 - me, &ch)) }
            };
            for (x, y) in pm.iter_mut().zip(q) { *x += w / tot * y }
            if let Some((net, st)) = self.people.as_mut() {
                if st.full() { **st = Store::new() }
                let z = net.see(b, st); let q = net.policy(b, &z, st, 1 - me, &ch);
                for (x, y) in ours.iter_mut().zip(net.policy(b, &z, st, me, &mine)) { *x += w / tot * y }
                // the menu holds what either thinks likely
                let own = p.clone();
                for (a, b) in p.iter_mut().zip(&q) { *a = 0.5 * *a + 0.5 * b }
                let (c, r) = self.cut(ch.clone(), p, self.p.theirs);
                let on = |q: &[f32]| { let mut m: Vec<f32> = c.iter().map(|x| q[ch.iter().position(|y| y == x).unwrap()]).collect(); norm(&mut m); m };
                if met > 0 { told.push(opened(self.past.unwrap(), b, 1 - me, &c, &on(&q))) }
                person.push(on(&q)); strong.push(on(&own)); opp.push((c, r)); continue;
            }
            if met > 0 {
                let q = opened(self.past.unwrap(), b, 1 - me, &ch, &p); let menu = p.iter().zip(&q).map(|(a, b)| 0.5 * a + 0.5 * b).collect();
                let (c, _) = self.cut(ch.clone(), menu, self.p.theirs);
                let on = |q: &[f32]| -> Vec<f32> { c.iter().map(|x| q[ch.iter().position(|y| y == x).unwrap()]).collect() };
                let (r, mut t) = (on(&p), on(&q)); norm(&mut t); told.push(t); opp.push((c, r)); continue;
            }
            opp.push(match HINT.get() { Some(c) if self.p.oracle => (vec![c], vec![1.0]), _ => self.cut(ch, p, self.p.theirs) });
        }
        let all = mine.clone();
        let (mut mine, mut pm) = self.cut(mine, pm, self.p.mine);
        for c in &self.want { if all.contains(c) && !mine.contains(c) { mine.push(*c); pm.push(1e-3) } }
        let mut ours: Vec<f32> = mine.iter().map(|c| ours[all.iter().position(|x| x == c).unwrap()]).collect(); if known { norm(&mut ours) }
        let mut w: Vec<(f32, Node)> = vec![];
        for (z, (p, b)) in worlds.iter().enumerate() {
            let (o, po) = std::mem::take(&mut opp[z]);
            let (a, pr) = if me == 0 { ([mine.clone(), o], [pm.clone(), po]) } else { ([o, mine.clone()], [po, pm.clone()]) };
            let n = self.fill(*b, a, pr, self.p.base);
            w.push((p / tot, n));
        }
        let n = mine.len();
        let mut reg: Vec<f32> = pm.iter().map(|p| p * 0.1).collect(); let mut mix = vec![1.0 / n as f32; n];
        let (temp, sway) = (self.p.temp, self.p.sway);
        // the engine type, as the values stand: near its best answer to a person in our place
        let engine = |w: &[(f32, Node)]| -> Vec<Vec<f32>> { w.iter().zip(&strong).map(|((_, nd), s)| { let k = nd.g.n[1 - me]; let mut q: Vec<f32> = (0..k).map(|j| (0..n).map(|i| ours[i] * if me == 0 { 1.0 - nd.g.m[i * k + j] } else { nd.g.m[j * n + i] }).sum::<f32>() / temp + sway * s[j].max(1e-4).ln()).collect(); softmax(&mut q); q }).collect() };
        let blend = |w: &[(f32, Node)]| -> Vec<Vec<f32>> { if lean <= 0.0 { return vec![]; } if met > 0 { return told.clone(); } let e = engine(w); (0..w.len()).map(|q| (0..e[q].len()).map(|j| (ty[0] * person[q][j] + ty[1] * e[q][j] + ty[2] * strong[q][j]) / lean).collect()).collect() };
        let mut model = blend(&w);
        let mut v = solve_worlds(&mut w, me, &mut reg, &mut mix, self.p.iters[2] * 2, lean, &model);
        let (mut steps, mut deep) = (0usize, 0usize);
        let alone = n == 1 && self.p.steps == 0;
        let ws: Vec<f32> = w.iter().map(|x| x.0).collect();
        while !alone && (self.p.steps == 0 || steps < self.p.steps) {
            if steps % 4 == 0 && t0.elapsed() >= self.p.time { break; }
            steps += 1;
            let z = draw(&ws, &mut self.r);
            let (i, j) = { let (m, p) = (w[z].1.g.mix.clone(), w[z].1.prior.clone()); self.pick(&m, &p) };
            let nd = &mut w[z].1;
            let q = i * nd.g.n[1] + j; let c = [nd.a[0][i], nd.a[1][j]]; let b = nd.b;
            let mut cell = std::mem::take(&mut nd.cells[q]); let mut vis = nd.visits[q];
            let (x, d) = self.grow_cell(&b, c, &mut cell, &mut vis, 0);
            deep += d;
            nd.cells[q] = cell; nd.visits[q] = vis; nd.g.m[q] = x;
            if steps % 16 == 0 {
                if self.p.sib > 0.0 { for y in w.iter_mut() { carry(&mut y.1.g, &y.1.cells, self.p.sib, self.p.sk) } }
                for r in reg.iter_mut() { *r *= 0.5 } for y in w.iter_mut() { for r in y.1.g.reg[1 - me].iter_mut() { *r *= 0.5 } }
                model = blend(&w);
                v = solve_worlds(&mut w, me, &mut reg, &mut mix, self.p.iters[2] / 2, lean, &model);
            }
        }
        if steps > 0 && self.p.sib > 0.0 { for y in w.iter_mut() { carry(&mut y.1.g, &y.1.cells, self.p.sib, self.p.sk) } }
        if steps > 0 { model = blend(&w); for r in reg.iter_mut() { *r *= 0.2 } for y in w.iter_mut() { for r in y.1.g.reg[1 - me].iter_mut() { *r *= 0.2 } } v = solve_worlds(&mut w, me, &mut reg, &mut mix, self.p.iters[2] * 2, lean, &model); }
        let each = (0..n).map(|i| { let mut u = 0.0; for (p, nd) in &w { let k = nd.g.n[1 - me]; for j in 0..k { u += p * nd.g.mix[1 - me][j] * if me == 0 { nd.g.m[i * k + j] } else { 1.0 - nd.g.m[j * n + i] } } } u }).collect();
        let types = if known { let e = engine(&w); w.iter().enumerate().map(|(q, (_, nd))| nd.a[1 - me].iter().enumerate().map(|(j, c)| (*c, [person[q][j], e[q][j], strong[q][j], nd.best[j]])).collect()).collect() } else { vec![] };
        let game = { let g = &w[0].1.g; let k = g.n[1 - me]; (0..n).flat_map(|i| (0..k).map(move |j| (i, j))).map(|(i, j)| if me == 0 { g.m[i * k + j] } else { 1.0 - g.m[j * n + i] }).collect() };
        let out = Found { game, types, mix: mine.iter().copied().zip(mix.iter().copied()).collect(), theirs: w.iter().map(|(_, nd)| nd.a[1 - me].iter().copied().zip(nd.g.mix[1 - me].iter().copied()).collect()).collect(), value: if me == 0 { v } else { 1.0 - v }, each, sims: self.sims, steps, depth: deep as f32 / steps.max(1) as f32 };
        self.nodes.clear();
        out
    }
    fn cut(&mut self, ch: Vec<Choice>, p: Vec<f32>, k: usize) -> (Vec<Choice>, Vec<f32>) {
        let mut ix: Vec<usize> = (0..ch.len()).collect();
        ix.sort_by(|&x, &y| p[y].total_cmp(&p[x]));
        let mut rest = ix.split_off(k.min(ch.len()));
        for _ in 0..self.p.extra { if rest.is_empty() { break; } let j = self.r.random(rest.len() as u32) as usize; ix.push(rest.swap_remove(j)); }
        (ix.iter().map(|&i| ch[i]).collect(), ix.iter().map(|&i| p[i]).collect())
    }
}

/// The choice to play from a mix: drawn from its weights above `floor`, or its likeliest (`floor` ≥ 1).
pub fn take(mix: &[(Choice, f32)], floor: f32, r: &mut Xoshiro) -> Choice {
    let top = mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap();
    if floor >= 1.0 { return top.0; }
    let l: Vec<f32> = mix.iter().map(|x| if x.1 >= floor.min(top.1) { x.1 } else { 0.0 }).collect();
    mix[draw(&l, r)].0
}

/// Which type an opponent is, from what it does: chances of person, engine, strong player, best play.
#[derive(Clone, Debug)]
pub struct Belief { pub odds: [f32; 4], pub cap: f32 }
impl Belief {
    pub fn new(start: [f32; 4], cap: f32) -> Belief { Belief { odds: start, cap } }
    /// What the search should lean on.
    pub fn types(&self) -> [f32; 3] { let o = &self.odds; let l = o[0] + o[1] + o[2]; let c = if l > self.cap { self.cap / l } else { 1.0 }; [o[0] * c, o[1] * c, o[2] * c] }
    /// An action seen: `fits` says which choices look like it. Every type also makes a tenth of its moves anyhow, so
    /// that one odd move proves little, and no type is ever ruled out.
    pub fn saw(&mut self, worlds: &[(f32, &Vec<(Choice, [f32; 4])>)], fits: impl Fn(&Choice) -> bool) {
        let m: Vec<(f32, Vec<(Choice, [f32; 4], bool)>)> = worlds.iter().map(|(w, m)| (*w, m.iter().map(|x| (x.0, x.1, fits(&x.0))).collect())).collect();
        self.saw_marked(&m.iter().map(|(w, m)| (*w, m)).collect::<Vec<_>>());
    }
    pub fn saw_marked(&mut self, worlds: &[(f32, &Vec<(Choice, [f32; 4], bool)>)]) {
        let mut l = [0f32; 4]; let mut t = 0.0;
        for (w, m) in worlds { let u = 0.1 * m.iter().filter(|x| x.2).count() as f32 / m.len() as f32; t += w; for k in 0..4 { l[k] += w * (0.9 * m.iter().filter(|x| x.2).map(|x| x.1[k]).sum::<f32>() + u + 0.002) } }
        if t <= 0.0 { return; }
        { let mut z = SEEN.lock().unwrap(); z.0 += 1.0; for k in 0..4 { z.1[k] += (l[k] / t).ln() as f64 } let o = self.odds; z.2 += ((0..4).map(|k| o[k] * l[k] / t).sum::<f32>()).ln() as f64; for k in 0..4 { z.3[k] += o[k] as f64 } }
        for k in 0..4 { self.odds[k] *= l[k] / t }
        norm(&mut self.odds); for x in self.odds.iter_mut() { *x = x.max(0.03) } norm(&mut self.odds);
    }
}

/// For the arena's report: actions seen, how likely each type and the running mix made them (log), mean odds.
pub static SEEN: std::sync::Mutex<(f64, [f64; 4], f64, [f64; 4])> = std::sync::Mutex::new((0.0, [0.0; 4], 0.0, [0.0; 4]));

#[cfg(test)]
mod carry_tests {
    use super::*;
    #[test]
    fn what_was_grown_moves_the_rest() {
        let leaf = |v: f32| vec![Sample { v, was: v, node: LEAF, seed: 0, n: 0 }];
        let mut cells = vec![leaf(0.5), leaf(0.6), leaf(0.4), leaf(1.0)];
        let mut g = Game::new([2, 2]); g.m = cells.iter().map(|l| l[0].v).collect();
        let was = g.m.clone(); carry(&mut g, &cells, 1.0, 2.0); assert_eq!(g.m, was); // nothing grown, nothing learnt
        cells[0][0].node = 7; cells[0][0].v = 0.3;
        carry(&mut g, &cells, 1.0, 2.0);
        assert_eq!(g.m[0], 0.3); assert_eq!(g.m[3], 1.0); // what is known stays
        assert!(g.m[1] < 0.6 && g.m[1] > 0.4, "{:?}", g.m); assert!(g.m[2] < 0.4 && g.m[2] > 0.2, "{:?}", g.m);
    }
}
