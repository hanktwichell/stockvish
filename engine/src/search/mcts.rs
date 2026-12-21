//! Simultaneous-move Monte Carlo tree search (SM-MCTS) with regret matching.
//!
//! Each node is one turn's decision for both sides. A visit draws each side's choice from its regret-matching
//! strategy (plus a little uniform exploration), simulates the turn with fresh randomness and goes on down; a new
//! node is scored by the evaluation. Each side's regrets are updated from the value that came back
//! (an importance-weighted estimate around the node's mean, so the update is unbiased with low variance), and the
//! side's average strategy converges toward an equilibrium of the depth-limited game: mixed play (Protect or
//! attack, which target) comes out of it rather than a pure best guess.
//!
//! The tree is open-loop: a node is reached by its sequence of joint choices, whatever the dice did on the way,
//! and its children are told apart by the joint choice and the shape of the next turn's options (a Pokémon fainted
//! or a choice lock changes them), so chance outcomes that change what can be chosen get nodes of their own.

use super::{advance, candidates, eval, reduced_candidates};
use crate::rng::{Rng, Xoshiro};
use crate::sim::choice::{Choice, SlotChoice};
use crate::sim::Ctx;
use crate::state::*;
use std::collections::HashMap;
use std::hash::{Hash, Hasher};

#[derive(Clone, Debug)]
pub struct MctsParams {
    /// Turns below the root before the evaluation takes over.
    pub depth: u8,
    /// Share of uniform exploration mixed into the regret-matching strategy.
    pub gamma: f32,
    /// Full candidate lists below the root too (otherwise the reduced ones: top attacks, status moves, a switch).
    pub full_below: bool,
    /// Weight, in visits, of the human model's policy (`human::model()`, both sides) in a node's strategy: the
    /// node plays `c / (c + n)` of the prior and the rest regret matching after `n` visits. 0: no prior (uniform
    /// until regrets build up, so nodes deep in the tree are played nearly at random).
    pub prior: f32,
}

impl Default for MctsParams {
    fn default() -> Self {
        MctsParams { depth: 3, gamma: 0.15, full_below: false, prior: 0.0 }
    }
}

#[derive(Clone)]
pub struct SideStats {
    pub choices: Vec<Choice>,
    regret: Vec<f32>,
    pub strat_sum: Vec<f32>,
    /// Mean value this side has received at the node (the baseline of the regret estimate).
    mean: f32,
    n: u32,
    /// The prior strategy and its weight in visits (empty: none).
    prior: Vec<f32>,
    prior_w: f32,
}

impl SideStats {
    pub fn new(choices: Vec<Choice>) -> Self {
        let k = choices.len();
        SideStats { choices, regret: vec![0.0; k], strat_sum: vec![0.0; k], mean: 0.5, n: 0, prior: vec![], prior_w: 0.0 }
    }

    pub fn with_prior(mut self, prior: Vec<f32>, w: f32) -> Self {
        if prior.len() == self.choices.len() && w > 0.0 {
            self.prior = prior;
            self.prior_w = w;
        }
        self
    }

    fn strategy(&self, out: &mut Vec<f32>) {
        out.clear();
        let pos: f32 = self.regret.iter().map(|r| r.max(0.0)).sum();
        let k = self.regret.len() as f32;
        if pos > 0.0 {
            out.extend(self.regret.iter().map(|r| r.max(0.0) / pos));
        } else if !self.prior.is_empty() {
            out.extend_from_slice(&self.prior);
            return;
        } else {
            out.extend(std::iter::repeat(1.0 / k).take(self.regret.len()));
        }
        if !self.prior.is_empty() {
            let w = self.prior_w / (self.prior_w + self.n as f32);
            for (x, q) in out.iter_mut().zip(&self.prior) {
                *x = w * q + (1.0 - w) * *x;
            }
        }
    }

    /// Draws a choice: returns (index, its probability under the sampling strategy).
    fn sample(&mut self, gamma: f32, rng: &mut Xoshiro, buf: &mut Vec<f32>) -> (usize, f32) {
        self.strategy(buf);
        let k = buf.len();
        for (s, &p) in self.strat_sum.iter_mut().zip(buf.iter()) {
            *s += p;
        }
        let g = if k > 1 { gamma } else { 0.0 };
        let mut r = rng.random(1 << 24) as f32 / (1 << 24) as f32;
        for i in 0..k {
            let p = (1.0 - g) * buf[i] + g / k as f32;
            if r < p || i == k - 1 {
                return (i, p);
            }
            r -= p;
        }
        (k - 1, 1.0)
    }

    /// Regret update after choice `a` (drawn with probability `p`) earned `v` (this side's value).
    fn update(&mut self, a: usize, p: f32, v: f32) {
        let b = self.mean;
        // estimate of each choice's value: b for the others, b + (v - b) / p for the one played (unbiased)
        let est_a = b + (v - b) / p.max(1e-3);
        for (i, r) in self.regret.iter_mut().enumerate() {
            let x = if i == a { est_a } else { b };
            *r += x - v;
        }
        self.n += 1;
        self.mean += (v - self.mean) / self.n.min(1000) as f32;
    }

    /// The average strategy (what converges), dust below `cut` removed.
    pub fn average(&self, cut: f32) -> Vec<f32> {
        let tot: f32 = self.strat_sum.iter().sum();
        if tot <= 0.0 {
            return vec![1.0 / self.choices.len() as f32; self.choices.len()];
        }
        let mut p: Vec<f32> = self.strat_sum.iter().map(|s| s / tot).collect();
        let kept: f32 = p.iter().filter(|&&x| x >= cut).sum();
        if kept > 0.0 {
            for x in p.iter_mut() {
                *x = if *x >= cut { *x / kept } else { 0.0 };
            }
        }
        p
    }
}

struct Node {
    sides: [SideStats; 2],
    visits: u32,
    value_sum: f64,
}

/// A search tree. Nodes are found by (parent, joint choice, shape of the options) in one map.
pub struct Tree {
    nodes: Vec<Node>,
    children: HashMap<u64, u32>,
    pub params: MctsParams,
    buf: Vec<f32>,
    /// Turn simulations spent.
    pub sims: u64,
    /// The deepest node created, in turns below the tree's root, and how many nodes each depth has (to 15).
    pub max_depth: u8,
    pub per_depth: [u32; 16],
}

/// FNV-1a over the two full choice lists: what can be chosen, independent of HP (the reduced lists are a subset
/// of these, so the choices a node stores are legal in every state that maps to it).
fn shape(c0: &[Choice], c1: &[Choice]) -> u64 {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    let mut put = |x: u64| {
        h ^= x;
        h = h.wrapping_mul(0x0000_0100_0000_01B3);
    };
    for list in [c0, c1] {
        put(list.len() as u64 | 0xFF00);
        for c in list {
            for s in c.slots {
                put(match s {
                    SlotChoice::Move { slot, target, mega } => 1 | (slot as u64) << 8 | ((target as u8) as u64) << 16 | (mega as u64) << 24,
                    SlotChoice::Switch(i) => 2 | (i as u64) << 8,
                    SlotChoice::Pass => 3,
                });
            }
        }
    }
    h
}

fn child_key(parent: u64, a: usize, b: usize, shape: u64) -> u64 {
    let mut h = std::collections::hash_map::DefaultHasher::new();
    (parent, a as u32, b as u32, shape).hash(&mut h);
    h.finish()
}

impl Tree {
    pub fn new(params: MctsParams) -> Self {
        Tree { nodes: vec![], children: HashMap::new(), params, buf: vec![], sims: 0, max_depth: 0, per_depth: [0; 16] }
    }

    fn options(&self, b: &Battle, side: usize, top: bool) -> Vec<Choice> {
        if top || self.params.full_below {
            candidates(b, side)
        } else {
            reduced_candidates(b, side)
        }
    }

    /// One visit of the subtree below `key` from state `b` (a move request or the end), `depth` turns left.
    /// Returns side 0's value. A node is created on its first visit and scored by the evaluation.
    pub fn visit(&mut self, key: u64, b: &Battle, depth: u8, rng: &mut Xoshiro) -> f32 {
        if b.ended || b.request != RequestKind::Move || depth == 0 {
            return eval::evaluate(b);
        }
        let f0 = candidates(b, 0);
        let f1 = candidates(b, 1);
        let k = child_key(key, usize::MAX, usize::MAX, shape(&f0, &f1));
        let idx = match self.children.get(&k) {
            Some(&i) => i as usize,
            None => {
                let (c0, c1) = if self.params.full_below { (f0, f1) } else { (self.options(b, 0, false), self.options(b, 1, false)) };
                let v = eval::evaluate(b);
                let sides = match super::human::model() {
                    Some(hm) if self.params.prior > 0.0 => {
                        let (q0, q1) = (hm.joint_probs(b, 0, &c0), hm.joint_probs(b, 1, &c1));
                        [SideStats::new(c0).with_prior(q0, self.params.prior), SideStats::new(c1).with_prior(q1, self.params.prior)]
                    }
                    _ => [SideStats::new(c0), SideStats::new(c1)],
                };
                self.nodes.push(Node { sides, visits: 1, value_sum: v as f64 });
                let d = self.params.depth.saturating_sub(depth);
                self.max_depth = self.max_depth.max(d);
                self.per_depth[(d as usize).min(15)] += 1;
                self.children.insert(k, (self.nodes.len() - 1) as u32);
                return v;
            }
        };
        let gamma = self.params.gamma;
        let mut buf = std::mem::take(&mut self.buf);
        let (a, pa) = self.nodes[idx].sides[0].sample(gamma, rng, &mut buf);
        let (bb, pb) = self.nodes[idx].sides[1].sample(gamma, rng, &mut buf);
        self.buf = buf;
        let ch = [self.nodes[idx].sides[0].choices[a], self.nodes[idx].sides[1].choices[bb]];
        let mut t = *b;
        {
            let mut cx = Ctx::new(rng);
            advance(&mut t, &mut cx, ch);
        }
        self.sims += 1;
        let v = self.visit(child_key(k, a, bb, 0), &t, depth - 1, rng);
        let n = &mut self.nodes[idx];
        n.sides[0].update(a, pa, v);
        n.sides[1].update(bb, pb, 1.0 - v);
        n.visits += 1;
        n.value_sum += v as f64;
        v
    }

    pub fn len(&self) -> usize {
        self.nodes.len()
    }
}

/// A whole search by SM-MCTS from the root, over one or more determinizations (our side's options must match in
/// all; each guess has its own opponent statistics, ours are shared).
pub fn search_mcts(dets: &[Battle], side: usize, time_ms: u64, max_iters: u64, seed: u64, params: &MctsParams) -> super::SearchResult {
    let t0 = crate::clock::Instant::now();
    let mut rng = Xoshiro::new(seed);
    let mine = candidates(&dets[0], side);
    let mut mine_s = SideStats::new(mine.clone());
    let mut theirs_s: Vec<SideStats> = dets.iter().map(|d| SideStats::new(candidates(d, 1 - side))).collect();
    let mut tree = Tree::new(params.clone());
    let mut buf = vec![];
    let mut iters = 0u64;
    let mut vsum = 0f64;
    loop {
        if iters % 16 == 0 && ((t0.elapsed().as_millis() as u64) >= time_ms || (max_iters > 0 && iters >= max_iters)) {
            break;
        }
        let k = (iters as usize) % dets.len();
        let (a, pa) = mine_s.sample(params.gamma, &mut rng, &mut buf);
        let (o, po) = theirs_s[k].sample(params.gamma, &mut rng, &mut buf);
        let ch = if side == 0 { [mine_s.choices[a], theirs_s[k].choices[o]] } else { [theirs_s[k].choices[o], mine_s.choices[a]] };
        let mut t = dets[k];
        {
            let mut cx = Ctx::new(&mut rng);
            advance(&mut t, &mut cx, ch);
        }
        tree.sims += 1;
        let key = child_key(k as u64, a, o, 1);
        let v0 = tree.visit(key, &t, params.depth, &mut rng);
        let v = if side == 0 { v0 } else { 1.0 - v0 };
        mine_s.update(a, pa, v);
        theirs_s[k].update(o, po, 1.0 - v);
        vsum += v as f64;
        iters += 1;
    }
    if std::env::var_os("VGC_MCTS_DEBUG").is_some() {
        let pol = mine_s.average(0.0);
        let mut top: Vec<(f32, usize)> = pol.iter().copied().zip(0..).collect();
        top.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        eprintln!(
            "mcts turn {} iters {} sims {} nodes {} value {:.3} mine {} theirs {} top {:?}",
            dets[0].turn, iters, tree.sims, tree.len(), vsum / iters.max(1) as f64, mine_s.choices.len(), theirs_s[0].choices.len(),
            top.iter().take(4).map(|x| format!("{:.2}", x.0)).collect::<Vec<_>>()
        );
    }
    let policy = mine_s.average(0.0);
    let opp_policy = theirs_s[0].average(0.0);
    let _ = rng.next_u64();
    super::SearchResult {
        choices: mine,
        policy,
        value: if iters > 0 { (vsum / iters as f64) as f32 } else { 0.5 },
        eq_value: if iters > 0 { (vsum / iters as f64) as f32 } else { 0.5 },
        opp_choices: theirs_s[0].choices.clone(),
        opp_policy,
        opp_eq: vec![],
        opp_human: vec![],
        row_values: vec![],
            row_worst: vec![],
        sims: tree.sims,
        ms: t0.elapsed().as_millis() as u64,
    }
}
