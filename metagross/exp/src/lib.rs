//! Experiment beside Metagross: the same network with richer facts on each option (`feat.rs`, `OF` 40 against 16).
//! Nothing in `src/` is changed; the search, the preview and the players are Metagross's own, given this crate's judge.
pub mod feat;
pub mod net;
pub mod rec;

use feat::Feat;
use metagross::judge::{softmax, terminal, Judge, Seen};
use net::Net;
use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};
use vgc::state::Battle;

pub fn xnet(path: &str) -> &'static Net {
    static N: OnceLock<Mutex<HashMap<String, &'static Net>>> = OnceLock::new();
    let mut m = N.get_or_init(Default::default).lock().unwrap();
    m.entry(path.to_string()).or_insert_with(|| Box::leak(Box::new(Net::load(path).unwrap_or_else(|e| panic!("{e}")))))
}

/// The judge a name stands for: `x:FILE` is a network of this crate, anything else is Metagross's own (`rules` or a network file).
pub fn judge(name: &str) -> Box<dyn Judge + Send> {
    match name.strip_prefix("x:") { Some(p) => Box::new(XJudge { net: xnet(p), n: 0 }), None => metagross::player::judge(name) }
}

fn joint(f: &Feat, logits: &[Vec<f32>; 4], s: usize) -> Vec<f32> {
    let sl = f.slots(s);
    let z = |q: usize, i: u8| logits[sl[q]].get(i as usize).copied().unwrap_or(0.0);
    let mut p: Vec<f32> = f.legal_ix[s].iter().map(|ix| z(0, ix[0]) + z(1, ix[1])).collect();
    softmax(&mut p);
    p
}

/// `metagross::judge::NetJudge` on this crate's features and network.
pub struct XJudge { pub net: &'static Net, pub n: u64 }
impl Judge for XJudge {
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
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> {
        self.n += ts.len() as u64;
        let live: Vec<usize> = (0..ts.len()).filter(|&i| !ts[i].ended).collect();
        let fs: Vec<Feat> = live.iter().map(|&i| Feat::new(&ts[i], 0, false)).collect();
        let v = self.net.values(&fs);
        let mut out: Vec<f32> = ts.iter().map(|t| if t.ended { terminal(t) } else { 0.0 }).collect();
        for (i, x) in live.into_iter().zip(v) { out[i] = x }
        out
    }
}

/// A player spec: `mgx:FILE:key=value:...` is Metagross's player (`mg:`, same keys) judging with a network of this crate.
pub fn player(spec: &str, seed: u64) -> Box<dyn vgc::search::player::Player> {
    if let Some(rest) = spec.strip_prefix("mgx:") {
        let (file, keys) = rest.split_once(':').unwrap_or((rest, ""));
        let mut m = metagross::player::Mg::new(&if keys.is_empty() { "mg:rules".to_string() } else { format!("mg:rules:{keys}") }, seed);
        m.judge = judge(&format!("x:{file}"));
        Box::new(m)
    } else if spec.starts_with("mg:") { Box::new(metagross::player::Mg::new(spec, seed)) } else { vgc::search::player::from_spec(spec, seed) }
}
