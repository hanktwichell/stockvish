//! What this opponent tends to do, learned while playing it.
//!
//! The network says how likely each of the other side's choices is for a player like the ones it learned from. A real
//! opponent leans its own way: it protects more or less, always takes the knockout, never switches, or simply plays its
//! likeliest move every time. A `Habit` is a small tilt on the network's probabilities (how sharply it follows them, and a
//! weight on each fact about an option, `feat::Opt::f`) fitted by one small step after each of the opponent's moves we see.
//! The search then answers a mixture of this prediction and an opponent who answers us as well as it can (`Search::trust`),
//! with the share of the prediction growing only as fast as it has predicted better than the network alone, and capped.
use crate::feat::*;
use vgc::sim::choice::Choice;
use vgc::state::*;

#[derive(Clone, Debug)]
pub struct Habit {
    pub th: [f32; OF],
    /// Power on the network's probability (1: as given; above: surer of the likeliest).
    pub beta: f32,
    /// Moves seen, and how much better (nats a move, measured before each step) the tilt predicted than the network alone.
    pub n: f32,
    pub gain: f32,
    pub rate: f32,
}
impl Default for Habit { fn default() -> Self { Habit { th: [0.0; OF], beta: 1.0, n: 0.0, gain: 0.0, rate: 0.03 } } }

/// The facts of each joint choice of `side`: its two options' facts added.
pub fn facts(b: &Battle, side: usize) -> (Vec<Choice>, Vec<[f32; OF]>) {
    let mut f = Feat::new(b, 0, true);
    let sl = f.slots(side);
    let of = f.legal_ix[side].iter().map(|ix| { let mut v = [0f32; OF]; for q in 0..2 { if let Some(e) = f.opt[sl[q]].get(ix[q] as usize) { for i in 0..OF { v[i] += e.f[i] } } } v }).collect();
    (std::mem::take(&mut f.legal[side]), of)
}

impl Habit {
    /// The tilted probabilities of choices with network probabilities `p` and facts `of`.
    pub fn probs(&self, p: &[f32], of: &[[f32; OF]]) -> Vec<f32> {
        let mut z: Vec<f32> = p.iter().zip(of).map(|(p, f)| self.beta * p.max(1e-6).ln() + self.th.iter().zip(f).map(|(a, b)| a * b).sum::<f32>()).collect();
        crate::judge::softmax(&mut z);
        z
    }
    /// One step towards what was seen: `hit[i]` says whether choice i agrees with it.
    pub fn learn(&mut self, p: &[f32], of: &[[f32; OF]], hit: &[bool]) {
        if p.len() < 2 || !hit.iter().any(|h| *h) || hit.iter().all(|h| *h) { return; }
        let q = self.probs(p, of);
        let (ph, p0): (f32, f32) = (q.iter().zip(hit).filter(|x| *x.1).map(|x| x.0).sum(), p.iter().zip(hit).filter(|x| *x.1).map(|x| x.0).sum());
        self.n += 1.0;
        let w = 1.0 / self.n.min(300.0);
        self.gain += w * ((ph.max(1e-4)).ln() - (p0.max(1e-4)).ln() - self.gain);
        // gradient of ln P(hit): the mean of each fact among the agreeing choices minus its mean overall
        let ph = ph.max(1e-6);
        let mut g = [0f32; OF];
        let mut gb = 0.0;
        for i in 0..q.len() {
            let c = if hit[i] { q[i] / ph - q[i] } else { -q[i] };
            for k in 0..OF { g[k] += c * of[i][k] }
            gb += c * p[i].max(1e-6).ln();
        }
        for k in 0..OF { self.th[k] = (self.th[k] * (1.0 - 0.002) + self.rate * g[k].clamp(-2.0, 2.0)).clamp(-3.0, 3.0) }
        self.beta = (self.beta + 0.002 * (1.0 - self.beta) + self.rate * gb.clamp(-2.0, 2.0)).clamp(0.3, 4.0);
    }
    /// The share of the prediction in what we answer, at most `cap`: none until it has predicted better than the network alone.
    pub fn trust(&self, cap: f32) -> f32 { cap * (self.gain / 0.25).clamp(0.0, 1.0) * (self.n / 40.0).min(1.0) }
}
