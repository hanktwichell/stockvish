//! The search. Both sides choose at once, so every node is a matrix game over the two sides' likeliest joint choices
//! (the policy's menu), solved by regret matching. A cell holds samples of the turn's chance; a sample's value is the
//! network's until the tree grows below it, then its own game's. Growth goes where the current strategies go, with a
//! share for each side's alternatives, and the values are carried back up after each step.
//!
//! At the root the opponent's hidden sets are several weighted worlds: one strategy of ours across all of them, one
//! of theirs in each.
use crate::net::*;
use std::time::{Duration, Instant};
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::choice::Choice;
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
    /// Processor cores. Above one the worlds grow side by side; with fewer worlds than cores, several trees grow from the same world and
    /// share what they find at its root.
    pub threads: usize,
    /// Team preview: how far to expect inexact picks (0: the game's solution).
    pub plean: f32,
    /// What our side is worth beyond the network's word against a person, in log-odds (see `View`), times the chance that it is one;
    /// and how much of the network's own log-odds to keep.
    pub edge: f32,
    pub keep: f32,
    /// More edge per Pokémon left beyond the last two.
    pub fade: f32,
    /// Judge every leaf that way, not just the root's outcomes.
    pub tree: bool,
    /// How far the turns after this one count on people's habits too, times the chance that it is a person (0: best play from both).
    pub habit: f32,
}
impl Default for Params {
    fn default() -> Self { Params { mine: 24, theirs: 16, inner: 6, time: Duration::from_millis(1000), steps: 0, explore: 0.5, widen: 1.0, iters: [120, 40, 200], extra: 0, base: 1, depth: 8, oracle: false, types: [0.0; 3], temp: 0.05, sway: 0.5, threads: 1, plean: 0.0, edge: 0.0, keep: 1.0, fade: 0.0, tree: false, habit: 0.0 } }
}

/// How side `me` sees an outcome. The network's win chance is between equals; the favourite wins more often than that, and has more to lose
/// than to gain from chance. `sure`: how likely it is that the other side is weaker (0 leaves values as they are).
#[derive(Copy, Clone)]
struct View { me: usize, sure: f32, keep: f32, edge: f32, fade: f32 }
impl View {
    const PLAIN: View = View { me: 0, sure: 0.0, keep: 1.0, edge: 0.0, fade: 0.0 };
    #[inline]
    fn see(&self, v: f32, left: f32) -> f32 {
        if self.sure == 0.0 || v <= 0.0 || v >= 1.0 { return v; }
        let e = self.edge + self.fade * (left - 2.0);
        let l = self.keep * (v / (1.0 - v)).ln() + if self.me == 0 { e } else { -e };
        v + self.sure * (1.0 / (1.0 + (-l).exp()) - v)
    }
    fn of(&self, b: &Battle, v: f32) -> f32 { if self.sure == 0.0 { v } else { self.see(v, (b.pokemon_left(0) + b.pokemon_left(1)) as f32) } }
    fn mean(&self, l: &[Sample]) -> f32 { l.iter().map(|x| self.see(x.v, x.left as f32)).sum::<f32>() / l.len() as f32 }
}

const LEAF: u32 = u32::MAX;
#[derive(Copy, Clone)]
struct Sample { v: f32, node: u32, seed: u64, n: u32, left: u8 }

pub struct Game { pub n: [usize; 2], pub m: Vec<f32>, pub reg: [Vec<f32>; 2], pub mix: [Vec<f32>; 2] }
impl Game { pub fn new(n: [usize; 2]) -> Game { Game { n, m: vec![0.0; n[0] * n[1]], reg: [vec![0.0; n[0]], vec![0.0; n[1]]], mix: [vec![1.0 / n[0] as f32; n[0]], vec![1.0 / n[1] as f32; n[1]]] } } }

struct Node { b: Battle, a: [Vec<Choice>; 2], prior: [Vec<f32>; 2], habit: Vec<f32>, g: Game, cells: Vec<Vec<Sample>>, visits: Vec<u32>, v: f32, best: Vec<f32> }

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

/// `solve` when side `foe` plays its `habit` a share `lean` of the time and its best the rest; its mix in `g` is the blend of both.
fn solve_habit(g: &mut Game, iters: usize, foe: usize, lean: f32, habit: &[f32]) -> f32 {
    let [n, k] = g.n;
    if n == 1 && k == 1 { return g.m[0]; }
    let mut x = vec![0f32; n]; let mut y = vec![0f32; k];
    let mut sx = vec![0f32; n]; let mut sy = vec![0f32; k];
    let mut ux = vec![0f32; n]; let mut uy = vec![0f32; k];
    let blend = |z: &mut [f32]| for (a, b) in z.iter_mut().zip(habit) { *a += lean * (b - *a) };
    for t in 0..iters {
        let w = (t + 1) as f32;
        from_regrets(&g.reg[0], &mut x);
        if foe == 0 { blend(&mut x) }
        uy.fill(0.0);
        for i in 0..n { if x[i] > 0.0 { let w = x[i]; for (u, m) in uy.iter_mut().zip(&g.m[i * k..(i + 1) * k]) { *u += w * m } } }
        for i in 0..n { sx[i] += w * x[i] }
        from_regrets(&g.reg[1], &mut y);
        let v: f32 = uy.iter().zip(&y).map(|(a, b)| a * b).sum();
        for j in 0..k { g.reg[1][j] = (g.reg[1][j] + v - uy[j]).max(0.0) }
        from_regrets(&g.reg[1], &mut y);
        if foe == 1 { blend(&mut y) }
        for i in 0..n { ux[i] = g.m[i * k..(i + 1) * k].iter().zip(&y).map(|(a, b)| a * b).sum() }
        if foe == 0 { from_regrets(&g.reg[0], &mut x) }
        let v: f32 = ux.iter().zip(&x).map(|(a, b)| a * b).sum();
        for i in 0..n { g.reg[0][i] = (g.reg[0][i] + ux[i] - v).max(0.0) }
        for j in 0..k { sy[j] += w * y[j] }
    }
    let tot = (iters * (iters + 1)) as f32 / 2.0;
    for i in 0..n { g.mix[0][i] = sx[i] / tot } for j in 0..k { g.mix[1][j] = sy[j] / tot }
    let mut v = 0.0;
    for i in 0..n { let r: f32 = g.m[i * k..(i + 1) * k].iter().zip(&g.mix[1]).map(|(a, b)| a * b).sum(); v += r * g.mix[0][i] }
    v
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

fn left(b: &Battle) -> u8 { (b.pokemon_left(0) + b.pokemon_left(1)) as u8 }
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

/// What one core keeps: the cards it has seen, and the tree below its worlds.
pub struct Crew { st: Store, sp: Store, nodes: Vec<Node>, sims: u64, r: Xoshiro }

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
    /// The other cores' own (kept from turn to turn, as `st` is); filled as needed when `threads` is above one.
    pub crew: Option<&'a mut Vec<Crew>>,
    /// How leaves are judged, and how far the turns after this one lean on people's habits.
    view: View,
    habit: f32,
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
    /// Per world, the game as it stood at the end: win chance of the searching side, our choices by theirs (the lab's).
    pub games: Vec<Vec<f32>>,
    /// Our choices as our own policy and as people's find them likely.
    pub prior: Vec<f32>,
    pub ours: Vec<f32>,
}

impl<'a> Search<'a> {
    pub fn new(net: &'a Net, st: &'a mut Store, p: Params, seed: u64) -> Search<'a> { if st.full() { *st = Store::new() } Search { net, st, p, r: Xoshiro::new(seed), nodes: vec![], sims: 0, judge: None, people: None, crew: None, view: View::PLAIN, habit: 0.0 } }

    fn leaf(&mut self, b: &Battle) -> f32 {
        if b.ended { return match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }; }
        match self.judge.as_mut() { Some(j) => j.value(b, self.st), None => self.view.of(b, self.net.value(b, self.st)) }
    }
    fn sample(&mut self, b: &Battle, c: [Choice; 2], seed: u64) -> (Battle, f32) {
        let mut t = *b;
        let mut g = Xoshiro::new(seed);
        t.choose(&mut Ctx::new(&mut g), c);
        self.sims += 1;
        let v = self.leaf(&t);
        (t, v)
    }
    /// Both sides' likeliest choices, and how likely a person in the other side's place finds that side's (when the search counts on habits).
    fn menus(&mut self, b: &Battle, k: [usize; 2], extra: usize) -> ([Vec<Choice>; 2], [Vec<f32>; 2], Vec<f32>) {
        let z = self.net.see(b, self.st);
        let mut a: [Vec<Choice>; 2] = Default::default(); let mut pr: [Vec<f32>; 2] = Default::default(); let mut habit = vec![];
        for s in 0..2 {
            let ch = b.legal_choices(s, false);
            let mut p = self.net.policy(b, &z, self.st, s, &ch);
            let mut q = vec![];
            if self.habit > 0.0 && s != self.view.me && ch.len() > 1 { if let Some((net, st)) = self.people.as_mut() {
                if st.full() { **st = Store::new() }
                let z = net.see(b, st); q = net.policy(b, &z, st, s, &ch);
                for (a, b) in p.iter_mut().zip(&q) { *a = 0.5 * *a + 0.5 * b }
            } }
            let mut ix: Vec<usize> = (0..ch.len()).collect();
            if ch.len() > k[s] { ix.select_nth_unstable_by(k[s] - 1, |&x, &y| p[y].total_cmp(&p[x])); }
            let mut rest = ix.split_off(k[s].min(ch.len()));
            for _ in 0..extra { if rest.is_empty() { break; } let j = self.r.random(rest.len() as u32) as usize; ix.push(rest.swap_remove(j)); }
            a[s] = ix.iter().map(|&i| ch[i]).collect(); pr[s] = ix.iter().map(|&i| p[i]).collect();
            if !q.is_empty() { habit = ix.iter().map(|&i| q[i]).collect(); norm(&mut habit) }
        }
        (a, pr, habit)
    }
    fn fill(&mut self, b: Battle, a: [Vec<Choice>; 2], prior: [Vec<f32>; 2], base: usize) -> Node {
        let n = [a[0].len(), a[1].len()];
        let mut g = Game::new(n);
        let seeds: Vec<u64> = (0..base).map(|_| self.r.next_u64()).collect();
        let mut cells = Vec::with_capacity(n[0] * n[1]);
        if self.judge.is_some() {
            for i in 0..n[0] { for j in 0..n[1] { let l: Vec<Sample> = seeds.iter().map(|&seed| { let (t, v) = self.sample(&b, [a[0][i], a[1][j]], seed); Sample { v, node: LEAF, seed, n: 0, left: left(&t) } }).collect(); cells.push(l); } }
        } else {
            // the network looks at a row's outcomes together
            let mut out: Vec<Battle> = Vec::with_capacity(n[1] * base);
            for i in 0..n[0] {
                out.clear();
                for j in 0..n[1] { for &seed in &seeds { let mut t = b; t.choose(&mut Ctx::new(&mut Xoshiro::new(seed)), [a[0][i], a[1][j]]); out.push(t); } }
                self.sims += out.len() as u64;
                let mut v = self.net.values(&out.iter().collect::<Vec<_>>(), self.st);
                if self.view.sure > 0.0 { for (v, b) in v.iter_mut().zip(&out) { *v = self.view.of(b, *v) } }
                for j in 0..n[1] { cells.push(seeds.iter().zip(&v[j * base..]).zip(&out[j * base..]).map(|((&seed, &v), t)| Sample { v, node: LEAF, seed, n: 0, left: left(t) }).collect()) }
            }
        }
        for (m, l) in g.m.iter_mut().zip(&cells) { *m = l.iter().map(|x: &Sample| x.v).sum::<f32>() / base as f32 }
        // start from the policy, so that ties and noise fall its way
        for s in 0..2 { for (r, p) in g.reg[s].iter_mut().zip(&prior[s]) { *r = p * 0.1 } }
        let visits = vec![0; n[0] * n[1]];
        Node { b, a, prior, habit: vec![], g, cells, visits, v: 0.5, best: vec![] }
    }
    fn expand(&mut self, b: Battle) -> u32 {
        let k = self.p.inner;
        let (a, pr, habit) = self.menus(&b, [k, k], 0);
        let mut n = self.fill(b, a, pr, 1);
        n.habit = habit;
        n.v = self.solve(&mut n, self.p.iters[0]);
        self.nodes.push(n);
        self.nodes.len() as u32 - 1
    }
    /// Solves a node below the root.
    fn solve(&self, n: &mut Node, iters: usize) -> f32 { if n.habit.is_empty() { solve(&mut n.g, iters) } else { solve_habit(&mut n.g, iters, 1 - self.view.me, self.habit, &n.habit) } }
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
            let (t, v) = self.sample(b, c, seed);
            cell.push(Sample { v, node: LEAF, seed, n: 0, left: left(&t) });
        }
        {
            let i = (0..cell.len()).min_by_key(|&i| cell[i].n).unwrap();
            cell[i].n += 1;
            if cell[i].node == LEAF {
                let mut t = *b; let mut g = Xoshiro::new(cell[i].seed);
                t.choose(&mut Ctx::new(&mut g), c);
                if !t.ended && depth < self.p.depth { let n = self.expand(t); cell[i].node = n; cell[i].v = self.nodes[n as usize].v; deep = 1; }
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
        for s in 0..2 { for r in nd.g.reg[s].iter_mut() { *r *= 0.5 } }
        let (view, habit) = (self.view, self.habit);
        nd.v = if nd.habit.is_empty() { solve(&mut nd.g, it) } else { solve_habit(&mut nd.g, it, 1 - view.me, habit, &nd.habit) };
        d
    }

    /// One growth step below a root cell; how deep it went.
    fn root_step(&mut self, nd: &mut Node, view: View) -> usize {
        let (i, j) = { let (m, p) = (nd.g.mix.clone(), nd.prior.clone()); self.pick(&m, &p) };
        let q = i * nd.g.n[1] + j; let c = [nd.a[0][i], nd.a[1][j]]; let b = nd.b;
        let mut cell = std::mem::take(&mut nd.cells[q]); let mut vis = nd.visits[q];
        let (x, d) = self.grow_cell(&b, c, &mut cell, &mut vis, 0);
        nd.g.m[q] = if view.sure == 0.0 { x } else { view.mean(&cell) }; nd.cells[q] = cell; nd.visits[q] = vis;
        d
    }
    /// The same work on every core at once: `f` with that core's own search and its share of the worlds.
    fn all_cores<R: Send>(net: &Net, people: Option<&Net>, p: &Params, view: View, habit: f32, crew: &mut [Crew], w: &mut [(f32, Node)], f: impl Fn(&mut Search, &mut [(f32, &mut Node)]) -> R + Sync) -> Vec<R> {
        let t = crew.len();
        let mut share: Vec<Vec<(f32, &mut Node)>> = (0..t).map(|_| vec![]).collect();
        for (i, x) in w.iter_mut().enumerate() { share[i % t].push((x.0, &mut x.1)) }
        let f = &f;
        std::thread::scope(|s| {
            let h: Vec<_> = crew.iter_mut().zip(share).map(|(c, mut l)| s.spawn(move || {
                let mut z = Search::new(net, &mut c.st, p.clone(), 0);
                (z.view, z.habit) = (view, habit); z.people = people.map(|n| (n, &mut c.sp));
                z.r = c.r.clone(); z.nodes = std::mem::take(&mut c.nodes);
                let o = f(&mut z, &mut l);
                c.nodes = std::mem::take(&mut z.nodes); c.r = z.r.clone(); c.sims += z.sims;
                o
            })).collect();
            h.into_iter().map(|x| x.join().unwrap()).collect()
        })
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
        let told = if self.p.oracle { HINT.get() } else { None };
        let known = self.people.is_some() && told.is_none(); let ty = if known { self.p.types } else { [0.0; 3] }; let lean = ty[0] + ty[1] + ty[2];
        // the edge is on every type but best play; it is applied to the leaves, or to the root's outcomes alone (`view`)
        let seen = View { me, sure: lean.min(1.0), keep: self.p.keep, edge: self.p.edge, fade: self.p.fade };
        let seen = if seen.edge == 0.0 && seen.fade == 0.0 && seen.keep == 1.0 { View { sure: 0.0, ..seen } } else { seen };
        let view = if self.p.tree { View::PLAIN } else { seen };
        (self.view, self.habit) = (View { sure: if self.p.tree { seen.sure } else { 0.0 }, ..seen }, self.p.habit * ty[0]);
        for (w, b) in worlds {
            let z = self.net.see(b, self.st);
            for (x, y) in pm.iter_mut().zip(self.net.policy(b, &z, self.st, me, &mine)) { *x += w / tot * y }
            let ch = b.legal_choices(1 - me, false);
            let mut p = self.net.policy(b, &z, self.st, 1 - me, &ch);
            if let (true, Some((net, st))) = (known, self.people.as_mut()) {
                if st.full() { **st = Store::new() }
                let z = net.see(b, st); let q = net.policy(b, &z, st, 1 - me, &ch);
                for (x, y) in ours.iter_mut().zip(net.policy(b, &z, st, me, &mine)) { *x += w / tot * y }
                // the menu holds what either thinks likely
                let own = p.clone();
                for (a, b) in p.iter_mut().zip(&q) { *a = 0.5 * *a + 0.5 * b }
                let (c, r) = self.cut(ch.clone(), p, self.p.theirs);
                let on = |q: &[f32]| { let mut m: Vec<f32> = c.iter().map(|x| q[ch.iter().position(|y| y == x).unwrap()]).collect(); norm(&mut m); m };
                person.push(on(&q)); strong.push(on(&own)); opp.push((c, r)); continue;
            }
            opp.push(match told { Some(c) => (vec![c], vec![1.0]), _ => self.cut(ch, p, self.p.theirs) });
        }
        let all = mine.clone();
        let (mine, pm) = self.cut(mine, pm, self.p.mine);
        let mut ours: Vec<f32> = mine.iter().map(|c| ours[all.iter().position(|x| x == c).unwrap()]).collect(); if known { norm(&mut ours) }
        let mut w: Vec<(f32, Node)> = vec![];
        let menus: Vec<([Vec<Choice>; 2], [Vec<f32>; 2])> = opp.into_iter().map(|(o, po)| if me == 0 { ([mine.clone(), o], [pm.clone(), po]) } else { ([o, mine.clone()], [po, pm.clone()]) }).collect();
        let n = mine.len();
        // several cores, unless the turn is the kind that is counted in steps, or there is nothing to choose
        let mut crew = if self.p.threads > 1 && self.p.steps == 0 && n > 1 && self.judge.is_none() { self.crew.take() } else { None };
        let copies = crew.as_ref().map_or(1, |_| self.p.threads.div_ceil(worlds.len()));
        if let Some(crew) = crew.as_mut() {
            crew.truncate(self.p.threads);
            while crew.len() < self.p.threads { crew.push(Crew { st: Store::new(), sp: Store::new(), nodes: vec![], sims: 0, r: Xoshiro::new(0) }) }
            for c in crew.iter_mut() { if c.st.full() { c.st = Store::new() } if c.sp.full() { c.sp = Store::new() } c.nodes.clear(); c.sims = 0; c.r = Xoshiro::new(self.r.next_u64()) }
            let total = worlds.len() * copies; let next = std::sync::atomic::AtomicUsize::new(0); let (net, p, menus, next, view) = (self.net, &self.p, &menus, &next, self.view);
            let mut got: Vec<(usize, Node)> = std::thread::scope(|s| {
                let h: Vec<_> = crew.iter_mut().map(|c| s.spawn(move || {
                    let mut l = vec![]; let mut z = Search::new(net, &mut c.st, p.clone(), 0); z.r = c.r.clone(); z.view = view;
                    loop { let i = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if i >= total { break; } let q = i % worlds.len(); let (a, pr) = menus[q].clone(); l.push((i, z.fill(worlds[q].1, a, pr, p.base))) }
                    c.sims = z.sims; c.r = z.r.clone(); l
                })).collect();
                h.into_iter().flat_map(|x| x.join().unwrap()).collect()
            });
            got.sort_by_key(|x| x.0);
            w.extend(got.into_iter().map(|(i, nd)| (worlds[i % worlds.len()].0 / tot, nd)));
        } else {
            for ((p, b), (a, pr)) in worlds.iter().zip(menus) { let n = self.fill(*b, a, pr, self.p.base); w.push((p / tot, n)); }
        }
        let k = worlds.len();
        if view.sure > 0.0 { for (_, nd) in w.iter_mut() { for (m, l) in nd.g.m.iter_mut().zip(&nd.cells) { *m = view.mean(l) } } }
        // a world's trees side by side share their samples of each root cell, and play its one solution
        let join = |w: &mut [(f32, Node)]| { if copies > 1 { for q in 0..k { for c in 0..w[q].1.cells.len() { let (mut t, mut m) = (0.0, 0usize); for z in 0..copies { let l = &w[q + z * k].1.cells[c]; t += l.iter().map(|x| view.see(x.v, x.left as f32)).sum::<f32>(); m += l.len() } w[q].1.g.m[c] = t / m as f32 } } } };
        let share = |w: &mut [(f32, Node)]| { for q in k..w.len() { let mix = w[q % k].1.g.mix.clone(); w[q].1.g.mix = mix } };
        join(&mut w);
        let mut reg: Vec<f32> = pm.iter().map(|p| p * 0.1).collect(); let mut mix = vec![1.0 / n as f32; n];
        let (temp, sway) = (self.p.temp, self.p.sway);
        // the engine type, as the values stand: near its best answer to a person in our place
        let engine = |w: &[(f32, Node)]| -> Vec<Vec<f32>> { w.iter().zip(&strong).map(|((_, nd), s)| { let k = nd.g.n[1 - me]; let mut q: Vec<f32> = (0..k).map(|j| (0..n).map(|i| ours[i] * if me == 0 { 1.0 - nd.g.m[i * k + j] } else { nd.g.m[j * n + i] }).sum::<f32>() / temp + sway * s[j].max(1e-4).ln()).collect(); softmax(&mut q); q }).collect() };
        let blend = |w: &[(f32, Node)]| -> Vec<Vec<f32>> { if lean <= 0.0 { return vec![]; } let e = engine(w); (0..w.len()).map(|q| (0..e[q].len()).map(|j| (ty[0] * person[q][j] + ty[1] * e[q][j] + ty[2] * strong[q][j]) / lean).collect()).collect() };
        let mut model = blend(&w[..k]);
        let mut v = solve_worlds(&mut w[..k], me, &mut reg, &mut mix, self.p.iters[2] * 2, lean, &model);
        let (mut steps, mut deep) = (0usize, 0usize);
        share(&mut w);
        let alone = n == 1 && self.p.steps == 0;
        if let Some(crew) = crew.as_mut() {
            // a slice of growth on every core, then the root is solved again
            while t0.elapsed() < self.p.time {
                let end = Instant::now() + Duration::from_millis(12).min(self.p.time.saturating_sub(t0.elapsed()));
                let l = Self::all_cores(self.net, self.people.as_ref().map(|x| x.0), &self.p, self.view, self.habit, crew, &mut w, |z, l| {
                    let ws: Vec<f32> = l.iter().map(|x| x.0).collect(); let (mut n, mut d) = (0, 0);
                    if !l.is_empty() { loop { let q = draw(&ws, &mut z.r); d += z.root_step(l[q].1, view); n += 1; if Instant::now() >= end { break; } } }
                    (n, d)
                });
                for (n, d) in l { steps += n; deep += d }
                join(&mut w);
                for r in reg.iter_mut() { *r *= 0.5 } for y in w[..k].iter_mut() { for r in y.1.g.reg[1 - me].iter_mut() { *r *= 0.5 } }
                model = blend(&w[..k]);
                v = solve_worlds(&mut w[..k], me, &mut reg, &mut mix, self.p.iters[2] / 2, lean, &model);
                share(&mut w);
            }
            self.sims += crew.iter().map(|c| c.sims).sum::<u64>();
            for c in crew.iter_mut() { c.nodes.clear() }
            w.truncate(k);
        }
        let ws: Vec<f32> = w.iter().map(|x| x.0).collect();
        while crew.is_none() && !alone && (self.p.steps == 0 || steps < self.p.steps) {
            if steps % 4 == 0 && t0.elapsed() >= self.p.time { break; }
            steps += 1;
            let z = draw(&ws, &mut self.r);
            deep += self.root_step(&mut w[z].1, view);
            if steps % 16 == 0 {
                for r in reg.iter_mut() { *r *= 0.5 } for y in w.iter_mut() { for r in y.1.g.reg[1 - me].iter_mut() { *r *= 0.5 } }
                model = blend(&w);
                v = solve_worlds(&mut w, me, &mut reg, &mut mix, self.p.iters[2] / 2, lean, &model);
            }
        }
        if steps > 0 { model = blend(&w); for r in reg.iter_mut() { *r *= 0.2 } for y in w.iter_mut() { for r in y.1.g.reg[1 - me].iter_mut() { *r *= 0.2 } } v = solve_worlds(&mut w, me, &mut reg, &mut mix, self.p.iters[2] * 2, lean, &model); }
        let each = (0..n).map(|i| { let mut u = 0.0; for (p, nd) in &w { let k = nd.g.n[1 - me]; for j in 0..k { u += p * nd.g.mix[1 - me][j] * if me == 0 { nd.g.m[i * k + j] } else { 1.0 - nd.g.m[j * n + i] } } } u }).collect();
        let types = if known { let e = engine(&w); w.iter().enumerate().map(|(q, (_, nd))| nd.a[1 - me].iter().enumerate().map(|(j, c)| (*c, [person[q][j], e[q][j], strong[q][j], nd.best[j]])).collect()).collect() } else { vec![] };
        let games = w.iter().map(|(_, nd)| { let g = &nd.g; let k = g.n[1 - me]; (0..n).flat_map(|i| (0..k).map(move |j| (i, j))).map(|(i, j)| if me == 0 { g.m[i * k + j] } else { 1.0 - g.m[j * n + i] }).collect() }).collect();
        let out = Found { games, prior: pm, ours: ours.clone(), types, mix: mine.iter().copied().zip(mix.iter().copied()).collect(), theirs: w.iter().map(|(_, nd)| nd.a[1 - me].iter().copied().zip(nd.g.mix[1 - me].iter().copied()).collect()).collect(), value: if me == 0 { v } else { 1.0 - v }, each, sims: self.sims, steps, depth: deep as f32 / steps.max(1) as f32 };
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
