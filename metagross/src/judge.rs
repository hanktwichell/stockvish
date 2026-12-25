//! Who says what a position is worth and which choices are likely: the network, or a few rules of thumb that start
//! the first round of self-play before any network exists.
use crate::feat::*;
use crate::net::Net;
use vgc::sim::choice::Choice;
use vgc::state::*;

pub struct Seen {
    /// Side 0's chance of winning.
    pub value: f32,
    /// Every legal joint choice of each side with its prior (empty when only the value was asked for).
    pub legal: [Vec<Choice>; 2],
    pub prior: [Vec<f32>; 2],
}

pub trait Judge {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen;
    /// How many positions it has judged.
    fn count(&self) -> u64;
    /// Side 0's chance of winning in each of several positions (the network judges them in one batch).
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> { ts.iter().map(|t| self.see(t, false).value).collect() }
    /// Whether `values` may use the fast 16-bit batch path (on by default).
    fn exact(&mut self, _on: bool) {}
}

pub fn terminal(b: &Battle) -> f32 { match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 } }

/// A joint choice's prior from its two options' scores.
pub fn joint(f: &Feat, logits: &[Vec<f32>; 4], s: usize) -> Vec<f32> {
    let sl = f.slots(s);
    let z = |q: usize, i: u8| logits[sl[q]].get(i as usize).copied().unwrap_or(0.0);
    let mut p: Vec<f32> = f.legal_ix[s].iter().map(|ix| z(0, ix[0]) + z(1, ix[1])).collect();
    softmax(&mut p);
    p
}
pub fn softmax(p: &mut [f32]) {
    let mx = p.iter().copied().fold(f32::MIN, f32::max);
    let mut t = 0.0;
    for v in p.iter_mut() { *v = (*v - mx).exp(); t += *v }
    for v in p.iter_mut() { *v /= t }
}

pub struct NetJudge<'a> { pub net: &'a Net, pub n: u64, pub exact: bool }
impl<'a> NetJudge<'a> { pub fn new(net: &'a Net) -> Self { NetJudge { net, n: 0, exact: false } } }
impl<'a> Judge for NetJudge<'a> {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen {
        self.n += 1;
        if b.ended { return Seen { value: terminal(b), legal: Default::default(), prior: Default::default() }; }
        let mut f = Feat::new(b, 0, policy);
        let o = self.net.eval(&f, policy);
        if !policy { return Seen { value: o.value, legal: Default::default(), prior: Default::default() }; }
        let prior = [joint(&f, &o.logits, 0), joint(&f, &o.logits, 1)];
        Seen { value: o.value, legal: std::mem::take(&mut f.legal), prior }
    }
    fn count(&self) -> u64 { self.n }
    fn exact(&mut self, on: bool) { self.exact = on }
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> {
        if self.exact { return ts.iter().map(|t| self.see(t, false).value).collect(); }
        self.n += ts.len() as u64;
        let live: Vec<usize> = (0..ts.len()).filter(|&i| !ts[i].ended).collect();
        let fs: Vec<Feat> = live.iter().map(|&i| Feat::new(&ts[i], 0, false)).collect();
        let v = self.net.values(&fs);
        let mut out: Vec<f32> = ts.iter().map(|t| if t.ended { terminal(t) } else { 0.0 }).collect();
        for (i, x) in live.into_iter().zip(v) { out[i] = x }
        out
    }
}

/// Before the first network: HP and numbers left for the value, damage for the choices.
pub struct Rules { pub n: u64 }
pub fn rule_value(b: &Battle) -> f32 {
    let side = |s: usize| (0..b.sides[s].n as usize).map(|i| { let m = &b.sides[s].mons[i]; if m.alive() { 0.6 + m.hp_fraction() } else { 0.0 } }).sum::<f32>();
    1.0 / (1.0 + (-1.1 * (side(0) - side(1))).exp())
}
pub fn rule_logits(f: &Feat) -> [Vec<f32>; 4] {
    let mut l: [Vec<f32>; 4] = Default::default();
    for s in 0..4 {
        l[s] = f.opt[s].iter().map(|e| {
            if e.f[1] > 0.0 { -1.2 } else if e.f[0] == 0.0 { 0.0 }
            else if e.f[4] > 0.0 && e.f[12] == 0.0 { -4.0 }
            else if e.f[12] > 0.0 { if e.f[11] > 0.0 { -0.3 } else { 0.2 } }
            else { 3.0 * (e.f[7] + e.f[15]).min(1.0) + 1.5 * e.f[8] + 0.3 * e.f[10] }
        }).collect();
    }
    l
}
impl Judge for Rules {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen {
        self.n += 1;
        if b.ended { return Seen { value: terminal(b), legal: Default::default(), prior: Default::default() }; }
        if !policy { return Seen { value: rule_value(b), legal: Default::default(), prior: Default::default() }; }
        let mut f = Feat::new(b, 0, true);
        let l = rule_logits(&f);
        let prior = [joint(&f, &l, 0), joint(&f, &l, 1)];
        Seen { value: rule_value(b), legal: std::mem::take(&mut f.legal), prior }
    }
    fn count(&self) -> u64 { self.n }
}
