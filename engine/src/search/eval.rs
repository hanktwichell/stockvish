//! Position evaluation: the probability that side 0 wins. A hand-made material/condition score passed through a
//! logistic; the learned evaluation (features + weights fitted on self-play) replaces it.

use crate::dex::*;
use crate::ids::ids;
use crate::state::*;

pub struct EvalWeights {
    pub alive: f32,
    pub hp: f32,
    pub status: [f32; 7],
    pub boost: f32,
    pub tailwind: f32,
    pub screen: f32,
    pub trick_room: f32,
    pub scale: f32,
}

pub const DEFAULT: EvalWeights = EvalWeights {
    alive: 0.45,
    hp: 0.55,
    // none, brn, par, slp, frz, psn, tox (fraction of the Pokémon's value lost)
    status: [0.0, 0.18, 0.15, 0.3, 0.35, 0.08, 0.15],
    boost: 0.06,
    tailwind: 0.09,
    screen: 0.05,
    trick_room: 0.10,
    scale: 1.15,
};

fn status_index(s: Status) -> usize {
    match s {
        Status::None => 0,
        Status::Brn => 1,
        Status::Par => 2,
        Status::Slp => 3,
        Status::Frz => 4,
        Status::Psn => 5,
        Status::Tox => 6,
    }
}

/// Material score of one side, in "Pokémon" units.
fn side_score(b: &Battle, s: usize, w: &EvalWeights) -> f32 {
    let side = &b.sides[s];
    let mut score = 0f32;
    for i in 0..side.n as usize {
        let m = &side.mons[i];
        if !m.alive() {
            continue;
        }
        let frac = m.hp as f32 / m.maxhp.max(1) as f32;
        let mut v = w.alive + w.hp * frac;
        let mut st = w.status[status_index(m.status)];
        if m.status == Status::Brn && m.stats[ATK] < m.stats[SPA] {
            st *= 0.4; // a special attacker barely minds a burn
        }
        v *= 1.0 - st;
        if m.active {
            let bsum: i32 = m.boosts[B_ATK].max(-2) as i32 + m.boosts[B_SPA].max(-2) as i32 + m.boosts[B_SPE] as i32
                + (m.boosts[B_DEF] as i32 + m.boosts[B_SPD] as i32) / 2;
            v += w.boost * (bsum as f32).clamp(-4.0, 6.0) * frac;
        }
        score += v;
    }
    let c = &side.cond;
    score += w.tailwind * c.tailwind as f32 / 4.0;
    score += w.screen * (c.reflect.max(c.aurora_veil) as f32 + c.light_screen.max(c.aurora_veil) as f32) / 5.0;
    score
}

fn mean_speed(b: &Battle, s: usize) -> f32 {
    let side = &b.sides[s];
    let (mut t, mut n) = (0f32, 0f32);
    for i in 0..side.n as usize {
        let m = &side.mons[i];
        if m.alive() {
            t += m.stats[SPE] as f32;
            n += 1.0;
        }
    }
    if n > 0.0 {
        t / n
    } else {
        0.0
    }
}

/// The learned evaluation: a linear model (`{"w": [...]}`) or the network (`{"kind": "mlp", ...}`), from
/// data/vnet_weights.json (the value network, built in; VGC_EVAL=linear: the linear weights in
/// data/eval_weights.json); VGC_EVAL_WEIGHTS=path overrides it, VGC_EVAL=heuristic turns it off.
pub enum Learned {
    Linear(Vec<f32>),
    Net(super::mlp::Mlp),
    /// The value network (`{"kind": "vnet", ...}`, `search::vnet`).
    VNet(super::vnet::VNet),
}

/// Loads a model file (for a player that brings its own evaluation); leaked, as players live for the process.
pub fn load_model(path: &str) -> Option<&'static Learned> {
    // once per file: players are made anew for every game
    static LOADED: std::sync::Mutex<Vec<(String, &'static Learned)>> = std::sync::Mutex::new(Vec::new());
    let mut all = LOADED.lock().unwrap();
    if let Some(x) = all.iter().find(|x| x.0 == path) {
        return Some(x.1);
    }
    let v: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).ok()?).ok()?;
    let l = if v.get("kind").and_then(|k| k.as_str()) == Some("mlp") {
        Learned::Net(super::mlp::Mlp::from_json(&v)?)
    } else if v.get("kind").and_then(|k| k.as_str()) == Some("vnet") {
        Learned::VNet(super::vnet::VNet::from_json(&v)?)
    } else {
        let mut w: Vec<f32> = v.get("w")?.as_array()?.iter().map(|x| x.as_f64().unwrap_or(0.0) as f32).collect();
        w.resize(super::features::N, 0.0);
        Learned::Linear(w)
    };
    let l: &'static Learned = Box::leak(Box::new(l));
    all.push((path.to_string(), l));
    Some(l)
}

pub fn learned() -> Option<&'static Learned> {
    if let Some(m) = MODEL.with(|m| m.get()) {
        return Some(m);
    }
    static W: std::sync::OnceLock<Option<Learned>> = std::sync::OnceLock::new();
    W.get_or_init(|| {
        if std::env::var("VGC_EVAL").map_or(false, |v| v == "heuristic") {
            return None;
        }
        let text = match std::env::var("VGC_EVAL_WEIGHTS") {
            Ok(path) => std::fs::read_to_string(path).ok()?,
            Err(_) if std::env::var("VGC_EVAL").map_or(false, |v| v == "linear") => {
                include_str!("../../data/eval_weights.json").to_string()
            }
            Err(_) => include_str!("../../data/vnet_weights.json").to_string(),
        };
        let v: serde_json::Value = serde_json::from_str(&text).ok()?;
        if v.get("kind").and_then(|k| k.as_str()) == Some("mlp") {
            return super::mlp::Mlp::from_json(&v).map(Learned::Net);
        }
        if v.get("kind").and_then(|k| k.as_str()) == Some("vnet") {
            return super::vnet::VNet::from_json(&v).map(Learned::VNet);
        }
        let w: Vec<f32> = v.get("w")?.as_array()?.iter().map(|x| x.as_f64().unwrap_or(0.0) as f32).collect();
        // older weights lack the newer features (listed last): they count for nothing
        let mut w = w;
        (w.len() <= super::features::N).then(|| {
            w.resize(super::features::N, 0.0);
            Learned::Linear(w)
        })
    })
    .as_ref()
}

thread_local! {
    /// A player's own model for this thread (A/B tests in one process).
    pub static MODEL: std::cell::Cell<Option<&'static Learned>> = const { std::cell::Cell::new(None) };
    /// Set by a player that wants the hand-made evaluation in this thread (A/B tests in one process).
    pub static FORCE_HEURISTIC: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}

/// Probability that side 0 wins.
pub fn evaluate(b: &Battle) -> f32 {
    if let Some(l) = learned().filter(|_| !FORCE_HEURISTIC.with(|f| f.get())) {
        if b.ended {
            return evaluate_with(b, &DEFAULT);
        }
        let z = match l {
            Learned::Linear(w) => super::features::features(b).iter().zip(w).map(|(a, b)| a * b).sum::<f32>(),
            Learned::Net(net) => {
                let (a, c) = super::features::side_pair(b);
                net.logit(&a, &c)
            }
            Learned::VNet(net) => return net.value(b),
        };
        return 1.0 / (1.0 + (-z).exp());
    }
    evaluate_with(b, &DEFAULT)
}

pub fn evaluate_with(b: &Battle, w: &EvalWeights) -> f32 {
    if b.ended {
        return match b.winner {
            Some(0) => 1.0,
            Some(_) => 0.0,
            None => 0.5,
        };
    }
    let _ = ids();
    let mut d = side_score(b, 0, w) - side_score(b, 1, w);
    if b.field.trick_room > 0 {
        let (s0, s1) = (mean_speed(b, 0), mean_speed(b, 1));
        let sign = if s0 < s1 { 1.0 } else if s0 > s1 { -1.0 } else { 0.0 };
        d += sign * w.trick_room * b.field.trick_room as f32 / 4.0;
    }
    1.0 / (1.0 + (-w.scale * d).exp())
}
