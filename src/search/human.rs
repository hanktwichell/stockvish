//! A model of how human players choose, fitted on Showdown logs (`logacts`, `tools/train/fit_human.py`): for each
//! active Pokémon, a conditional logit over its legal options, P(o) ∝ exp(w · f(o)), with the features below.
//! The search uses it as a prior over the opponent's choices.

use crate::dex::*;
use crate::ids::ids;
use crate::sim::choice::{Choice, SlotChoice, TeamChoice};
use std::collections::HashMap;
use std::sync::OnceLock;
use crate::state::*;

use super::player::damage_frac;

pub const NAMES: [&str; 40] = [
    "switch", "mega", "protect", "protect_repeat", "protect_low_hp", "protect_threatened", "fakeout_ok", "fakeout_bad",
    "tailwind_set", "tailwind_up", "trickroom_good", "trickroom_bad", "speed_drop", "redirect", "helping_hand",
    "guard", "other_status", "setup", "heal", "damage", "ko", "best", "dmg_rel", "hits_ally", "spread",
    "no_effect", "target_hp", "target_faster", "priority", "status_redundant", "repeat_move", "switch_hp",
    "switch_low_user", "switch_threatened", "switch_resist", "switch_turn1", "struggle", "attack_threatened",
    "target_low", "turn1_protect",
];
pub const N: usize = NAMES.len();

/// Features of a side's two options together (humans coordinate their two Pokémon).
pub const PAIR_NAMES: [&str; 9] = [
    "double_target", "double_ko", "both_protect", "both_switch", "fakeout_support", "hh_attack", "redirect_support",
    "spread_ally_protect", "split_target",
];
pub const PN: usize = PAIR_NAMES.len();

/// Pair features of options `o` (slot 0) and `q` (slot 1), with their option features `f` and `g`.
pub fn pair_features(o: &SlotChoice, q: &SlotChoice, f: &[f32; N], g: &[f32; N]) -> [f32; PN] {
    let i = |n: &str| idx(n);
    let mut out = [0f32; PN];
    let single = |c: &SlotChoice, x: &[f32; N]| match *c {
        SlotChoice::Move { target, .. } if x[i("damage")] > 0.0 && x[i("spread")] == 0.0 && target > 0 => Some(target),
        _ => None,
    };
    let (t1, t2) = (single(o, f), single(q, g));
    if let (Some(a), Some(b)) = (t1, t2) {
        if a == b {
            out[0] = 1.0;
            if f[i("ko")] == 0.0 && g[i("ko")] == 0.0 && f[i("damage")] + g[i("damage")] >= 1.0 {
                out[1] = 1.0;
            }
        } else {
            out[8] = 1.0;
        }
    }
    out[2] = (f[i("protect")] > 0.0 && g[i("protect")] > 0.0) as u8 as f32;
    out[3] = (f[i("switch")] > 0.0 && g[i("switch")] > 0.0) as u8 as f32;
    let support = |x: &[f32; N]| x[i("tailwind_set")] > 0.0 || x[i("trickroom_good")] > 0.0 || x[i("setup")] > 0.0;
    let either = |a: &dyn Fn(&[f32; N]) -> bool, b: &dyn Fn(&[f32; N]) -> bool| (a(f) && b(g)) || (a(g) && b(f));
    out[4] = either(&|x| x[i("fakeout_ok")] > 0.0, &support) as u8 as f32;
    out[5] = either(&|x| x[i("helping_hand")] > 0.0, &|x| x[i("damage")] > 0.0) as u8 as f32;
    out[6] = either(&|x| x[i("redirect")] > 0.0, &support) as u8 as f32;
    out[7] = either(&|x| x[i("hits_ally")] > 0.0, &|x| x[i("protect")] > 0.0) as u8 as f32;
    out
}

fn idx(name: &str) -> usize {
    NAMES.iter().position(|n| *n == name).unwrap()
}

/// A small network for the option scores (`fit_human_mlp.py`): score = u . z + v . tanh(W z + b), z the option's
/// features and its move rate, standardized.
pub struct OptionMlp {
    pub mean: Vec<f32>,
    pub std: Vec<f32>,
    pub u: Vec<f32>,
    /// inputs x hidden, row-major (numpy's W)
    pub w: Vec<f32>,
    pub b: Vec<f32>,
    pub v: Vec<f32>,
}

impl OptionMlp {
    fn from_json(v: &serde_json::Value) -> Option<OptionMlp> {
        let f = |k: &str| -> Option<Vec<f32>> {
            let a = v.get(k)?.as_array()?;
            let mut out = vec![];
            for x in a {
                match x.as_array() {
                    Some(row) => out.extend(row.iter().map(|y| y.as_f64().unwrap_or(0.0) as f32)),
                    None => out.push(x.as_f64()? as f32),
                }
            }
            Some(out)
        };
        let m = OptionMlp { mean: f("mean")?, std: f("std")?, u: f("u")?, w: f("W")?, b: f("b")?, v: f("v")? };
        let d = N + 1;
        (m.mean.len() == d && m.std.len() == d && m.u.len() == d && m.w.len() == d * m.b.len() && m.v.len() == m.b.len())
            .then_some(m)
    }

    fn score(&self, x: &[f32; N], rate: f32) -> f32 {
        let h = self.b.len();
        let mut z = [0f32; N + 1];
        for i in 0..N {
            z[i] = (x[i] - self.mean[i]) / self.std[i];
        }
        z[N] = (rate - self.mean[N]) / self.std[N];
        let mut acc = self.b.clone();
        let mut lin = 0f32;
        for (i, &zi) in z.iter().enumerate() {
            if zi == 0.0 {
                continue;
            }
            lin += self.u[i] * zi;
            let row = &self.w[i * h..(i + 1) * h];
            for k in 0..h {
                acc[k] += row[k] * zi;
            }
        }
        lin + acc.iter().zip(&self.v).map(|(a, v)| a.tanh() * v).sum::<f32>()
    }
}

/// The human policy's weights (`data/human_policy.json`): `w` for the features, and how often each Pokémon picks
/// each move when it can (`rates`, "species|move", log rate; `move_rates` per move; switching is the move "switch"),
/// weighted by `w_rate`.
pub struct HumanModel {
    pub w: [f32; N],
    pub w_rate: f32,
    pub base_rate: f32,
    pub rates: HashMap<(SpeciesId, i32), f32>,
    pub move_rates: HashMap<i32, f32>,
    /// Weights of the pair features (`w_pair`; zeros: the two slots choose independently).
    pub w_pair: [f32; PN],
    /// Team preview: per base species, log rates of [lead, back, left out] (`preview`).
    pub preview: HashMap<SpeciesId, [f32; 3]>,
    /// When present (`mlp`), scores the options in place of `w` and `w_rate`.
    pub mlp: Option<OptionMlp>,
}

fn move_key(name: &str) -> Option<i32> {
    match name {
        "switch" => Some(-1),
        "pass" => Some(-2),
        "struggle" => Some(-3),
        _ => dex().move_id(name).map(|m| m as i32),
    }
}

/// The model in `data/human_policy.json` (or `$VGC_HUMAN`), loaded once.
pub fn model() -> Option<&'static HumanModel> {
    static M: OnceLock<Option<HumanModel>> = OnceLock::new();
    M.get_or_init(|| {
        let path = std::env::var("VGC_HUMAN").unwrap_or_else(|_| {
            let root = env!("CARGO_MANIFEST_DIR");
            format!("{root}/data/human_policy.json")
        });
        HumanModel::load(&path)
    })
    .as_ref()
}

impl HumanModel {
    pub fn load(path: &str) -> Option<HumanModel> {
        let v: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(path).ok()?).ok()?;
        let a = v.get("w")?.as_array()?;
        if a.len() != N {
            return None;
        }
        let mut w = [0f32; N];
        for (i, x) in a.iter().enumerate() {
            w[i] = x.as_f64()? as f32;
        }
        let d = dex();
        let mut rates = HashMap::new();
        for (k, x) in v.get("rates").and_then(|r| r.as_object()).into_iter().flatten() {
            let mut it = k.split('|');
            let (Some(sp), Some(mv)) = (it.next(), it.next()) else { continue };
            if let (Some(sp), Some(mv)) = (d.species_id(sp), move_key(mv)) {
                rates.insert((sp, mv), x.as_f64().unwrap_or(0.0) as f32);
            }
        }
        let mut move_rates = HashMap::new();
        for (k, x) in v.get("move_rates").and_then(|r| r.as_object()).into_iter().flatten() {
            if let Some(mv) = move_key(k) {
                move_rates.insert(mv, x.as_f64().unwrap_or(0.0) as f32);
            }
        }
        let mut w_pair = [0f32; PN];
        if let Some(a) = v.get("w_pair").and_then(|x| x.as_array()) {
            for (k, x) in a.iter().enumerate().take(PN) {
                w_pair[k] = x.as_f64().unwrap_or(0.0) as f32;
            }
        }
        let mut preview = HashMap::new();
        for (k, x) in v.get("preview").and_then(|r| r.as_object()).into_iter().flatten() {
            if let (Some(sp), Some(a)) = (d.species_id(k), x.as_array()) {
                if a.len() == 3 {
                    let r = |i: usize| a[i].as_f64().unwrap_or(-1.1) as f32;
                    preview.insert(sp, [r(0), r(1), r(2)]);
                }
            }
        }
        Some(HumanModel {
            mlp: v.get("mlp").and_then(OptionMlp::from_json),
            preview,
            w_pair,
            w,
            w_rate: v.get("w_rate").and_then(|x| x.as_f64()).unwrap_or(0.0) as f32,
            base_rate: v.get("base_rate").and_then(|x| x.as_f64()).unwrap_or(-1.5) as f32,
            rates,
            move_rates,
        })
    }

    fn rate(&self, sp: SpeciesId, mv: i32) -> f32 {
        if let Some(&r) = self.rates.get(&(sp, mv)) {
            return r;
        }
        self.move_rates.get(&mv).copied().unwrap_or(self.base_rate)
    }

    /// The model's probabilities of each of `opts` (the slot's options, in order).
    pub fn probs(&self, b: &Battle, p: Pos, opts: &[SlotChoice]) -> Vec<f32> {
        self.probs_and_features(b, p, opts).0
    }

    pub fn probs_and_features(&self, b: &Battle, p: Pos, opts: &[SlotChoice]) -> (Vec<f32>, Vec<[f32; N]>) {
        let f = option_features(b, p, opts);
        let m = b.m(p);
        let s: Vec<f32> = f
            .iter()
            .zip(opts)
            .map(|(x, o)| {
                let mv = match *o {
                    SlotChoice::Move { slot, .. } if slot < 4 => m.moves[slot as usize] as i32,
                    SlotChoice::Move { .. } => -3,
                    SlotChoice::Switch(_) => -1,
                    SlotChoice::Pass => -2,
                };
                let rate = self.rate(m.base_species, mv);
                match &self.mlp {
                    Some(n) => n.score(x, rate),
                    None => x.iter().zip(self.w.iter()).map(|(a, b)| a * b).sum::<f32>() + self.w_rate * rate,
                }
            })
            .collect();
        let mx = s.iter().cloned().fold(f32::MIN, f32::max);
        let e: Vec<f32> = s.iter().map(|x| (x - mx).exp()).collect();
        let z: f32 = e.iter().sum();
        (e.iter().map(|x| x / z).collect(), f)
    }

    /// The model's probability of each team preview choice of `side` (which two lead, which two follow).
    pub fn preview_probs(&self, b: &Battle, side: usize, options: &[TeamChoice]) -> Vec<f32> {
        let sd = &b.sides[side];
        let n = sd.n as usize;
        let r: Vec<[f32; 3]> =
            (0..n).map(|i| self.preview.get(&sd.mons[i].base_species).copied().unwrap_or([-1.0986; 3])).collect();
        let s: Vec<f32> = options
            .iter()
            .map(|o| {
                (0..n)
                    .map(|i| match o.0.iter().position(|&x| x as usize == i) {
                        Some(0) | Some(1) => r[i][0],
                        Some(_) => r[i][1],
                        None => r[i][2],
                    })
                    .sum()
            })
            .collect();
        let mx = s.iter().cloned().fold(f32::MIN, f32::max);
        let e: Vec<f32> = s.iter().map(|x| (x - mx).exp()).collect();
        let z: f32 = e.iter().sum();
        e.iter().map(|x| x / z).collect()
    }

    /// The model's probability of each of a side's joint `choices` (a product over the two slots, renormalized
    /// over the list). Choices outside the model's options get a small floor.
    pub fn joint_probs(&self, b: &Battle, side: usize, choices: &[Choice]) -> Vec<f32> {
        let mut per: [HashMap<SlotChoice, (f32, [f32; N])>; 2] = [HashMap::new(), HashMap::new()];
        for slot in 0..2 {
            let p = Pos::new(side, slot);
            if !b.is_active_alive(p) {
                continue;
            }
            let opts = b.slot_options(side, slot, false);
            if opts.len() < 2 {
                continue;
            }
            let (q, f) = self.probs_and_features(b, p, &opts);
            for ((o, q), f) in opts.iter().zip(q).zip(f) {
                per[slot].insert(*o, (q, f));
            }
        }
        let pairs = !per[0].is_empty() && !per[1].is_empty() && self.w_pair.iter().any(|&x| x != 0.0);
        let mut out: Vec<f32> = choices
            .iter()
            .map(|c| {
                let mut x: f32 = (0..2)
                    .map(|k| if per[k].is_empty() { 1.0 } else { per[k].get(&c.slots[k]).map_or(0.0, |e| e.0).max(1e-4) })
                    .product();
                if pairs {
                    if let (Some(a), Some(bb)) = (per[0].get(&c.slots[0]), per[1].get(&c.slots[1])) {
                        let g = pair_features(&c.slots[0], &c.slots[1], &a.1, &bb.1);
                        x *= g.iter().zip(&self.w_pair).map(|(u, v)| u * v).sum::<f32>().exp();
                    }
                }
                x
            })
            .collect();
        let z: f32 = out.iter().sum();
        if z > 0.0 {
            for x in out.iter_mut() {
                *x /= z;
            }
        }
        out
    }
}

fn is_protect(mid: MoveId) -> bool {
    let k = ids();
    [
        k.m_protect, k.m_detect, k.m_spikyshield, k.m_kingsshield, k.m_banefulbunker, k.m_silktrap,
        k.m_burningbulwark, k.m_obstruct, k.m_maxguard,
    ]
    .contains(&mid)
}

fn speed_drop(mid: MoveId) -> bool {
    let k = ids();
    [k.m_icywind, k.m_electroweb, k.m_bulldoze, k.m_rocktomb, k.m_scaryface, k.m_thunderwave, k.m_glare, k.m_nuzzle, k.m_mudshot]
        .contains(&mid)
}

/// Best fraction of `t`'s HP (capped at 1) any of `q`'s attacks takes.
fn best_threat(b: &Battle, q: Pos, t: Pos) -> f32 {
    let d = dex();
    let m = b.m(q);
    let mut best = 0f32;
    for i in 0..m.nmoves as usize {
        let mid = m.moves[i];
        let mv = d.mv(mid);
        if mv.is_status() {
            continue;
        }
        let mut f = damage_frac(b, q, mid, t).min(1.0);
        if mv.target.is_spread() {
            f *= 0.75;
        }
        best = best.max(f);
    }
    best
}

/// Mean type effectiveness (−1 resist … +1 weak, immune −2) of the foes' attacks on types `types`.
fn resist_score(b: &Battle, p: Pos, types: [Type; 2]) -> f32 {
    let d = dex();
    let (mut sum, mut n) = (0f32, 0f32);
    for q in b.foes_alive(p) {
        let m = b.m(q);
        for i in 0..m.nmoves as usize {
            let mv = d.mv(m.moves[i]);
            if mv.is_status() {
                continue;
            }
            let mut e = 0i32;
            let mut immune = false;
            for t in types {
                if t == Type::Typeless {
                    continue;
                }
                match d.type_mod(mv.typ, t) {
                    Some(x) => e += x as i32,
                    None => immune = true,
                }
            }
            sum += if immune { -2.0 } else { e as f32 };
            n += 1.0;
        }
    }
    if n > 0.0 {
        sum / n
    } else {
        0.0
    }
}

/// Features of each of the slot's options `opts` for the Pokémon at `p`.
pub fn option_features(b: &Battle, p: Pos, opts: &[SlotChoice]) -> Vec<[f32; N]> {
    let k = ids();
    let d = dex();
    let m = b.m(p);
    let side = p.side as usize;
    let hp = m.hp_fraction();
    let turn1 = b.turn <= 1;
    // what the foes threaten on this Pokémon
    let threatened = b.foes_alive(p).map(|q| best_threat(b, q, p)).fold(0f32, f32::max);
    let my_speed = b.action_speed(p);
    let avg_speed = |s: usize| {
        let v: Vec<f32> =
            (0..2).map(|k| Pos::new(s, k)).filter(|&q| b.is_active_alive(q)).map(|q| b.speed(q) as f32).collect();
        if v.is_empty() {
            0.0
        } else {
            v.iter().sum::<f32>() / v.len() as f32
        }
    };
    let tr_good = avg_speed(side) < avg_speed(1 - side);

    // damage of each (move slot, target location) once
    let mut dmg: Vec<(f32, f32, f32, f32)> = Vec::with_capacity(opts.len()); // damage, kos, ally hit, no effect
    for o in opts {
        let mut r = (0f32, 0f32, 0f32, 0f32);
        if let SlotChoice::Move { slot, target, .. } = *o {
            if slot < 4 {
                let mid = m.moves[slot as usize];
                let mv = d.mv(mid);
                if !mv.is_status() {
                    let hit = |t: Pos, mult: f32, r: &mut (f32, f32, f32, f32)| {
                        let f = damage_frac(b, p, mid, t);
                        let ko = f > 1.0;
                        let f = f.min(1.0) * mult;
                        if t.side == p.side {
                            r.2 += f;
                        } else {
                            r.0 += f;
                            if ko {
                                r.1 += 1.0;
                            }
                        }
                    };
                    match mv.target {
                        Target::AllAdjacentFoes => {
                            for t in b.foes_alive(p) {
                                hit(t, 0.75, &mut r);
                            }
                        }
                        Target::AllAdjacent => {
                            for t in b.foes_alive(p) {
                                hit(t, 0.75, &mut r);
                            }
                            if let Some(a) = b.ally_alive(p) {
                                hit(a, 0.75, &mut r);
                            }
                        }
                        _ => {
                            if let Some(t) = p.from_loc(target) {
                                if b.is_active_alive(t) {
                                    hit(t, 1.0, &mut r);
                                }
                            }
                        }
                    }
                    if r.0 + r.2 <= 0.0 {
                        r.3 = 1.0;
                    }
                }
            }
        }
        dmg.push(r);
    }
    let best = dmg.iter().map(|r| r.0).fold(0f32, f32::max);

    let mut out = Vec::with_capacity(opts.len());
    for (oi, o) in opts.iter().enumerate() {
        let mut f = [0f32; N];
        match *o {
            SlotChoice::Pass => {}
            SlotChoice::Switch(i) => {
                let s = &b.sides[side].mons[i as usize];
                f[idx("switch")] = 1.0;
                f[idx("switch_hp")] = s.hp_fraction();
                f[idx("switch_low_user")] = 1.0 - hp;
                f[idx("switch_threatened")] = threatened;
                f[idx("switch_resist")] = resist_score(b, p, s.types) - resist_score(b, p, m.types);
                f[idx("switch_turn1")] = turn1 as u8 as f32;
            }
            SlotChoice::Move { slot, target, mega } => {
                f[idx("mega")] = mega as u8 as f32;
                if slot == 4 {
                    f[idx("struggle")] = 1.0;
                    out.push(f);
                    continue;
                }
                let mid = m.moves[slot as usize];
                let mv = d.mv(mid);
                if m.last_move == Some(mid) && !is_protect(mid) {
                    f[idx("repeat_move")] = 1.0;
                }
                if mv.is_status() {
                    let own_tw = b.sides[side].cond.tailwind > 0;
                    if is_protect(mid) {
                        f[idx("protect")] = 1.0;
                        f[idx("protect_repeat")] = (m.vol.stall_counter > 1) as u8 as f32;
                        f[idx("protect_low_hp")] = 1.0 - hp;
                        f[idx("protect_threatened")] = threatened;
                        f[idx("turn1_protect")] = turn1 as u8 as f32;
                    } else if mid == k.m_tailwind {
                        f[idx(if own_tw { "tailwind_up" } else { "tailwind_set" })] = 1.0;
                    } else if mid == k.m_trickroom {
                        let good = tr_good && b.field.trick_room == 0;
                        f[idx(if good { "trickroom_good" } else { "trickroom_bad" })] = 1.0;
                    } else if speed_drop(mid) {
                        f[idx("speed_drop")] = 1.0;
                    } else if mid == k.m_followme || mid == k.m_ragepowder {
                        f[idx("redirect")] = 1.0;
                    } else if mid == k.m_helpinghand {
                        f[idx("helping_hand")] = 1.0;
                    } else if mid == k.m_wideguard || mid == k.m_quickguard {
                        f[idx("guard")] = 1.0;
                    } else if mv.heal.is_some() {
                        f[idx("heal")] = 1.0 - hp;
                    } else if matches!(mv.target, Target::User | Target::Allies | Target::AllySide)
                        && mv.boosts.map_or(false, |x| x.iter().map(|&v| v as i32).sum::<i32>() > 0)
                    {
                        f[idx("setup")] = 1.0;
                    } else {
                        f[idx("other_status")] = 1.0;
                    }
                    if let Some(st) = mv.status {
                        let t = p.from_loc(target).filter(|t| b.is_active_alive(*t));
                        let redundant = match t {
                            Some(t) => b.m(t).status != Status::None || t.side == p.side,
                            None => b.foes_alive(p).all(|t| b.m(t).status != Status::None),
                        };
                        let _ = st;
                        f[idx("status_redundant")] = redundant as u8 as f32;
                    }
                } else {
                    if mid == k.m_fakeout {
                        f[idx(if m.move_actions == 0 { "fakeout_ok" } else { "fakeout_bad" })] = 1.0;
                    } else if speed_drop(mid) {
                        f[idx("speed_drop")] = 1.0;
                    }
                    let (dm, kos, ally, none) = dmg[oi];
                    f[idx("damage")] = dm;
                    f[idx("ko")] = kos;
                    f[idx("best")] = (best > 0.0 && dm >= best - 1e-6) as u8 as f32;
                    f[idx("dmg_rel")] = if best > 0.0 { dm / best } else { 0.0 };
                    f[idx("hits_ally")] = ally;
                    f[idx("spread")] = mv.target.is_spread() as u8 as f32;
                    f[idx("no_effect")] = none;
                    f[idx("priority")] = (mv.priority > 0) as u8 as f32;
                    f[idx("attack_threatened")] = threatened;
                    if let Some(t) = p.from_loc(target).filter(|t| t.side != p.side && b.is_active_alive(*t)) {
                        let th = b.m(t).hp_fraction();
                        f[idx("target_hp")] = th;
                        f[idx("target_faster")] = (b.action_speed(t) > my_speed) as u8 as f32;
                        // the weaker of the two foes
                        let other = b.foes_alive(p).filter(|&q| q != t).map(|q| b.m(q).hp_fraction()).next();
                        f[idx("target_low")] = other.map_or(0.0, |oh| (th < oh) as u8 as f32);
                    }
                }
            }
        }
        out.push(f);
    }
    out
}
