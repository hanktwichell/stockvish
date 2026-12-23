//! A second look at what the other side will do. The human model (`super::human`) judges each action by what kind of
//! action it is; by the time the search has tried every pair once, it also knows how well each of their actions would do.
//! People and bots lean towards actions that work, against what we are likely to play as much as against our best, so
//! a small network fitted on recorded replies (`tools/train/fit_reply.py`) puts the two together. (The idea is Stockvish
//! Tyranitar's `foresee`, whose predictions of our ladder's replies were much sharper than ours.)
use super::{human, nash};
use crate::dex::dex;
use crate::sim::choice::{Choice, SlotChoice};
use crate::state::Battle;

/// The human model's own features the second look reads too, both Pokémon's added up.
const READ: [&str; 33] = [
    "mega", "protect_repeat", "protect_threatened", "fakeout_ok", "tailwind_set", "trickroom_good", "speed_drop", "redirect",
    "helping_hand", "setup", "heal", "damage", "ko", "best", "dmg_rel", "hits_ally", "spread", "no_effect", "target_hp",
    "target_faster", "repeat_move", "switch_low_user", "switch_threatened", "switch_resist", "attack_threatened", "target_danger",
    "target_protected", "ko_first", "switch_threat", "switch_deal", "ctx_hit_first", "ctx_hit_sum", "ctx_alive_diff",
];
/// How it does in the search, and what kind of action it is.
const F0: usize = 26;
/// what is known of one of their joint actions
pub const F: usize = F0 + READ.len() + human::PN;

/// One guess at their sets (a block of the matrix): `at(i, j)` is our win chance with our choice i against their j.
/// `q` is the human model's chance of each of theirs, `ours` of each of ours.
pub fn features(hm: &human::HumanModel, b: &Battle, side: usize, theirs: &[Choice], q: &[f32], ours: &[f32], at: impl Fn(usize, usize) -> f32) -> Vec<[f32; F]> {
    let (n, m) = (ours.len(), theirs.len());
    // the block from their side, rows theirs
    let u: Vec<f32> = (0..m).flat_map(|j| (0..n).map(move |i| (i, j))).map(|(i, j)| 1.0 - at(i, j)).collect();
    let sol = nash::solve(&u, m, n, if n * m > 4000 { 200 } else { 500 });
    let z = ours.iter().sum::<f32>().max(1e-9);
    // how each does against our balanced play, against anything, against what a person would do here, and what we might
    // play (half of each)
    let val = |w: &dyn Fn(usize) -> f32| -> Vec<f32> { (0..m).map(|j| (0..n).map(|i| u[j * n + i] * w(i)).sum()).collect() };
    let cz = sol.col.iter().sum::<f32>().max(1e-9);
    let vs = [val(&|i| sol.col[i] / cz), val(&|_| 1.0 / n as f32), val(&|i| ours[i] / z), val(&|i| 0.5 * ours[i] / z + 0.5 * sol.col[i] / cz)];
    let best = |v: &[f32]| v.iter().cloned().fold(f32::MIN, f32::max);
    let tops: Vec<f32> = vs.iter().map(|v| best(v)).collect();
    let mean: Vec<f32> = vs.iter().map(|v| v.iter().zip(q).map(|(a, b)| a * b).sum::<f32>()).collect();
    let mut low: Vec<f32> = (0..m)
        .map(|j| {
            let mut r = u[j * n..(j + 1) * n].to_vec();
            r.sort_by(f32::total_cmp);
            let k = (n / 10).clamp(1, 5);
            r[..k].iter().sum::<f32>() / k as f32
        })
        .collect();
    let ltop = best(&low);
    low.iter_mut().for_each(|x| *x -= ltop);
    let rank = |v: &[f32], j: usize| v.iter().filter(|x| **x > v[j]).count() as f32 / m as f32;
    let o = 1 - side;
    static WHICH: std::sync::OnceLock<Vec<usize>> = std::sync::OnceLock::new();
    let more = hm.joint_features(b, o, theirs, WHICH.get_or_init(|| READ.iter().map(|n| human::idx(n)).collect()));
    let left = |s: usize| b.sides[s].mons[..b.sides[s].n as usize].iter().filter(|m| !m.fainted).count() as f32 / 4.0;
    (0..m)
        .map(|j| {
            let mut f = [0f32; F];
            f[0] = (q[j] + 1e-6).ln();
            for k in 0..4 {
                f[1 + k] = 10.0 * (vs[k][j] - tops[k]);
                f[5 + k] = 10.0 * (vs[k][j] - mean[k]);
            }
            f[9] = 10.0 * low[j];
            f[10] = sol.row[j];
            f[11] = (sol.row[j] + 1e-3).ln();
            f[12] = rank(&vs[2], j);
            f[13] = rank(&vs[0], j);
            f[14] = sol.value;
            f[15] = (m as f32).ln();
            f[16] = (b.turn == 1) as u8 as f32;
            f[17] = left(o);
            f[18] = left(side);
            let mut aim = [0i8; 2];
            for k in 0..2 {
                match theirs[j].slots[k] {
                    SlotChoice::Switch(_) => f[19] += 1.0,
                    SlotChoice::Move { slot, target, .. } if slot < 4 => {
                        let mi = b.sides[o].active[k] as usize;
                        if mi < 6 {
                            let mv = dex().mv(b.sides[o].mons[mi].moves[slot as usize]);
                            if mv.stalling {
                                f[20] += 1.0;
                            } else if mv.is_status() {
                                f[21] += 1.0;
                            } else {
                                f[22] += 1.0;
                                aim[k] = target as i8;
                                if mv.priority > 0 {
                                    f[23] += 1.0;
                                }
                            }
                        }
                    }
                    _ => {}
                }
            }
            f[24] = (aim[0] > 0 && aim[0] == aim[1]) as u8 as f32;
            f[25] = (0.5 - sol.value).abs();
            f[F0..].copy_from_slice(&more[j]);
            f
        })
        .collect()
}

/// Two hidden layers over an action's features and the average action's; its output is added to the human model's log
/// chance.
pub struct Reply {
    mean: Vec<f32>,
    scale: Vec<f32>,
    /// (weights, biases) of each layer, weights by input
    layers: Vec<(Vec<f32>, Vec<f32>)>,
    prior: f32,
}

impl Reply {
    pub fn from_json(v: &serde_json::Value) -> Option<Reply> {
        let vec = |v: &serde_json::Value| -> Option<Vec<f32>> { v.as_array()?.iter().map(|x| x.as_f64().map(|x| x as f32)).collect() };
        let layers: Option<Vec<_>> = v["layers"].as_array()?.iter().map(|l| Some((vec(&l["w"])?, vec(&l["b"])?))).collect();
        let r = Reply { mean: vec(&v["mean"])?, scale: vec(&v["scale"])?, layers: layers?, prior: v["prior"].as_f64()? as f32 };
        // fitted on the first features only?
        let n = r.mean.len();
        let mut dim = 2 * n;
        for (w, b) in &r.layers {
            if w.len() != dim * b.len() {
                return None;
            }
            dim = b.len();
        }
        ((n == F0 || n == F) && r.scale.len() == n && dim == 1).then_some(r)
    }

    pub fn probs(&self, f: &[[f32; F]]) -> Vec<f32> {
        let n = self.mean.len();
        let z: Vec<Vec<f32>> = f.iter().map(|x| (0..n).map(|i| ((x[i] - self.mean[i]) * self.scale[i]).clamp(-8.0, 8.0)).collect()).collect();
        let mid: Vec<f32> = (0..n).map(|i| z.iter().map(|x| x[i]).sum::<f32>() / z.len().max(1) as f32).collect();
        let l: Vec<f32> = z
            .iter()
            .zip(f)
            .map(|(x, raw)| {
                let mut a: Vec<f32> = x.iter().chain(&mid).copied().collect();
                for (k, (w, b)) in self.layers.iter().enumerate() {
                    let h = b.len();
                    let mut o = b.clone();
                    for (i, &v) in a.iter().enumerate() {
                        if v != 0.0 {
                            for (o, w) in o.iter_mut().zip(&w[i * h..(i + 1) * h]) {
                                *o += v * w;
                            }
                        }
                    }
                    if k + 1 < self.layers.len() {
                        o.iter_mut().for_each(|x| *x = x.max(0.0));
                    }
                    a = o;
                }
                a[0] + self.prior * raw[0]
            })
            .collect();
        let top = l.iter().cloned().fold(f32::MIN, f32::max);
        let e: Vec<f32> = l.iter().map(|x| (x - top).exp()).collect();
        let t: f32 = e.iter().sum();
        e.into_iter().map(|x| x / t).collect()
    }
}

/// The network of a file (`None` if it can't be read), loaded once per path.
pub fn load(path: &str) -> Option<&'static Reply> {
    static ALL: std::sync::Mutex<Vec<(String, Option<&'static Reply>)>> = std::sync::Mutex::new(vec![]);
    let mut all = ALL.lock().unwrap();
    if let Some(x) = all.iter().find(|x| x.0 == path) {
        return x.1;
    }
    let r = std::fs::read_to_string(path).ok().and_then(|t| serde_json::from_str(&t).ok()).and_then(|v| Reply::from_json(&v)).map(|r| &*Box::leak(Box::new(r)));
    if r.is_none() {
        eprintln!("second look: can't read {path}; going without");
    }
    all.push((path.to_string(), r));
    r
}

thread_local! {
    /// A player's own second look (`rp=PATH`), over $VGC_REPLY.
    pub static MODEL: std::cell::Cell<Option<&'static Reply>> = const { std::cell::Cell::new(None) };
    /// Set to Some: the search leaves here what it saw of the first guess's actions (training data).
    pub static TAP: std::cell::RefCell<Option<Vec<[f32; F]>>> = const { std::cell::RefCell::new(None) };
}

/// The second look in force: the player's own, else the environment's.
pub fn model() -> Option<&'static Reply> {
    static ENV: std::sync::OnceLock<Option<&'static Reply>> = std::sync::OnceLock::new();
    MODEL.with(|c| c.get()).or_else(|| *ENV.get_or_init(|| std::env::var("VGC_REPLY").ok().and_then(|p| load(&p))))
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A network that adds nothing leaves the human model's chances; one that likes the first feature sharpens them.
    #[test]
    fn a_silent_network_changes_nothing() {
        let net = |prior: f32, out: f32| {
            let zeros = |n: usize| vec![0f32; n];
            let v = serde_json::json!({"mean": zeros(F), "scale": vec![1f32; F], "prior": prior,
                "layers": [{"w": zeros(2 * F * 4), "b": zeros(4)}, {"w": zeros(4), "b": [out]}]});
            Reply::from_json(&v).unwrap()
        };
        let q = [0.5f32, 0.3, 0.2];
        let f: Vec<[f32; F]> = q.iter().map(|x| { let mut f = [0f32; F]; f[0] = x.ln(); f }).collect();
        for (a, b) in net(1.0, 0.7).probs(&f).iter().zip(q) {
            assert!((a - b).abs() < 1e-5);
        }
        assert!(net(2.0, 0.0).probs(&f)[0] > 0.6);
        assert!(Reply::from_json(&serde_json::json!({"mean": [0.0], "scale": [1.0], "prior": 1.0, "layers": []})).is_none());
    }
}
