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
    /// `values`, and for each position `keeps()` numbers appended to `kept` (all of them or none) from which `see_kept`
    /// gives the position's choices later without judging it again. The search keeps them for the cells it may grow.
    fn values_kept(&mut self, ts: &[Battle], _kept: &mut Vec<f32>) -> Vec<f32> { self.values(ts) }
    fn keeps(&self) -> usize { 0 }
    /// `see(b, true)` for a position whose numbers were kept.
    fn see_kept(&mut self, b: &Battle, _kept: &[f32]) -> Seen { self.see(b, true) }
    /// Whether `values` may use the fast 16-bit batch path (on by default).
    fn exact(&mut self, _on: bool) {}
    /// Whether the judge keeps numbers for `see_kept` (on by default where it can).
    fn keep(&mut self, _on: bool) {}
    /// Whether its features may use the memory of damage numbers (`feat::memo`; on by default). Off only to measure.
    fn memo(&mut self, _on: bool) {}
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

/// What `NetJudge` asks of a network, whatever its width (`net.rs`).
pub trait Eval: Sync {
    /// Numbers kept of a position for `scores`.
    const KEEP: usize;
    /// The viewer's chance of winning, and the options' scores if `policy`.
    fn one(&self, f: &Feat, policy: bool) -> (f32, [Vec<f32>; 4]);
    fn many(&self, fs: &[Feat], kept: Option<&mut Vec<f32>>) -> Vec<f32>;
    fn scores(&self, f: &Feat, h: &[f32]) -> [Vec<f32>; 4];
}
pub struct NetJudge<'a, N: Eval = Net> { pub net: &'a N, pub n: u64, pub exact: bool, /** Keep the tokens of judged positions for `see_kept` (`MG_NOKEEP=1`: off). */ pub keep: bool, nomemo: bool }
impl<'a, N: Eval> NetJudge<'a, N> { pub fn new(net: &'a N) -> Self { NetJudge { net, n: 0, exact: false, keep: std::env::var("MG_NOKEEP").is_err(), nomemo: false } }
    /// The features of a position. (A judge told to do without the damage memory says so each time: the switch is the thread's.)
    fn feat(&self, b: &Battle, policy: bool) -> Feat {
        if !self.nomemo { return Feat::new(b, 0, policy); }
        memo::set_off(true);
        let f = Feat::new(b, 0, policy);
        memo::set_off(std::env::var("MG_NOMEMO").is_ok());
        f
    }
}
impl<'a, N: Eval> Judge for NetJudge<'a, N> {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen {
        self.n += 1;
        if b.ended { return Seen { value: terminal(b), legal: Default::default(), prior: Default::default() }; }
        let mut f = self.feat(b, policy);
        let (value, logits) = self.net.one(&f, policy);
        if !policy { return Seen { value, legal: Default::default(), prior: Default::default() }; }
        let prior = [joint(&f, &logits, 0), joint(&f, &logits, 1)];
        Seen { value, legal: std::mem::take(&mut f.legal), prior }
    }
    fn count(&self) -> u64 { self.n }
    fn exact(&mut self, on: bool) { self.exact = on }
    fn keep(&mut self, on: bool) { self.keep = on }
    fn memo(&mut self, on: bool) { self.nomemo = !on }
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> {
        if self.exact { return ts.iter().map(|t| self.see(t, false).value).collect(); }
        self.batch(ts, None)
    }
    fn keeps(&self) -> usize { if self.keep && !self.exact { N::KEEP } else { 0 } }
    fn values_kept(&mut self, ts: &[Battle], kept: &mut Vec<f32>) -> Vec<f32> {
        if self.keeps() == 0 { return self.values(ts); }
        self.batch(ts, Some(kept))
    }
    fn see_kept(&mut self, b: &Battle, kept: &[f32]) -> Seen {
        self.n += 1;
        if b.ended { return Seen { value: terminal(b), legal: Default::default(), prior: Default::default() }; }
        let mut f = self.feat(b, true);
        let logits = self.net.scores(&f, kept);
        let prior = [joint(&f, &logits, 0), joint(&f, &logits, 1)];
        // the value is not asked for again: the search has it from the batch
        Seen { value: 0.5, legal: std::mem::take(&mut f.legal), prior }
    }
}

impl<'a, N: Eval> NetJudge<'a, N> {
    fn batch(&mut self, ts: &[Battle], kept: Option<&mut Vec<f32>>) -> Vec<f32> {
        self.n += ts.len() as u64;
        let live: Vec<usize> = (0..ts.len()).filter(|&i| !ts[i].ended).collect();
        let fs: Vec<Feat> = live.iter().map(|&i| self.feat(&ts[i], false)).collect();
        let mut out: Vec<f32> = ts.iter().map(|t| if t.ended { terminal(t) } else { 0.0 }).collect();
        match kept {
            None => for (i, x) in live.into_iter().zip(self.net.many(&fs, None)) { out[i] = x },
            Some(kept) => {
                // a place for every position, ended ones included, so that the search can count
                let mut k = Vec::with_capacity(fs.len() * N::KEEP);
                let v = self.net.many(&fs, Some(&mut k));
                let base = kept.len();
                kept.resize(base + ts.len() * N::KEEP, 0.0);
                for (q, (i, x)) in live.into_iter().zip(v).enumerate() {
                    out[i] = x;
                    kept[base + i * N::KEEP..base + (i + 1) * N::KEEP].copy_from_slice(&k[q * N::KEEP..(q + 1) * N::KEEP]);
                }
            }
        }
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
