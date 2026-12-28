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

pub const NAMES: [&str; 68] = [
    "switch", "mega", "protect", "protect_repeat", "protect_low_hp", "protect_threatened", "fakeout_ok", "fakeout_bad",
    "tailwind_set", "tailwind_up", "trickroom_good", "trickroom_bad", "speed_drop", "redirect", "helping_hand",
    "guard", "other_status", "setup", "heal", "damage", "ko", "best", "dmg_rel", "hits_ally", "spread",
    "no_effect", "target_hp", "target_faster", "priority", "status_redundant", "repeat_move", "switch_hp",
    "switch_low_user", "switch_threatened", "switch_resist", "switch_turn1", "struggle", "attack_threatened",
    "target_low", "turn1_protect",
    // since Dec 22 (`Dmg::V2`), from `matchup::estimate`; the ctx_ ones are the same for all of the slot's options
    "ctx_hit_first", "ctx_hit_sum", "ctx_hp", "ctx_deal", "ctx_trick_room", "ctx_tailwind", "ctx_foe_tailwind",
    "ctx_alive_diff", "ctx_ally_hit", "target_danger", "target_protected", "ko_first", "switch_threat", "ally_covers",
    "switch_deal", "ctx_turn", "ctx_just_in", "ctx_bench", "ctx_ko_first", "ctx_foe_fakeout", "ctx_ally_deal", "ctx_foes",
    "target_faster_any", "target_physical", "target_last_status", "target_deal", "target_statused", "accuracy",
];
pub const N: usize = NAMES.len();
/// The features of the models fitted before (`Dmg::V1`), which come first.
pub const N_V1: usize = 40;

/// Features of a side's two options together (humans coordinate their two Pokémon).
pub const PAIR_NAMES: [&str; 9] = [
    "double_target", "double_ko", "both_protect", "both_switch", "fakeout_support", "hh_attack", "redirect_support",
    "spread_ally_protect", "split_target",
];
pub const PN: usize = PAIR_NAMES.len();

/// Pair features of options `o` (slot 0) and `q` (slot 1), with their option features `f` and `g`.
pub fn pair_features(o: &SlotChoice, q: &SlotChoice, f: &[f32; N], g: &[f32; N]) -> [f32; PN] {
    let mut out = [0f32; PN];
    let single = |c: &SlotChoice, x: &[f32; N]| match *c {
        SlotChoice::Move { target, .. } if x[const { idx("damage") }] > 0.0 && x[const { idx("spread") }] == 0.0 && target > 0 => Some(target),
        _ => None,
    };
    let (t1, t2) = (single(o, f), single(q, g));
    if let (Some(a), Some(b)) = (t1, t2) {
        if a == b {
            out[0] = 1.0;
            if f[const { idx("ko") }] == 0.0 && g[const { idx("ko") }] == 0.0 && f[const { idx("damage") }] + g[const { idx("damage") }] >= 1.0 {
                out[1] = 1.0;
            }
        } else {
            out[8] = 1.0;
        }
    }
    out[2] = (f[const { idx("protect") }] > 0.0 && g[const { idx("protect") }] > 0.0) as u8 as f32;
    out[3] = (f[const { idx("switch") }] > 0.0 && g[const { idx("switch") }] > 0.0) as u8 as f32;
    let support = |x: &[f32; N]| x[const { idx("tailwind_set") }] > 0.0 || x[const { idx("trickroom_good") }] > 0.0 || x[const { idx("setup") }] > 0.0;
    fn either(f: &[f32; N], g: &[f32; N], a: impl Fn(&[f32; N]) -> bool, b: impl Fn(&[f32; N]) -> bool) -> bool {
        (a(f) && b(g)) || (a(g) && b(f))
    }
    out[4] = either(f, g, |x| x[const { idx("fakeout_ok") }] > 0.0, support) as u8 as f32;
    out[5] = either(f, g, |x| x[const { idx("helping_hand") }] > 0.0, |x| x[const { idx("damage") }] > 0.0) as u8 as f32;
    out[6] = either(f, g, |x| x[const { idx("redirect") }] > 0.0, support) as u8 as f32;
    out[7] = either(f, g, |x| x[const { idx("hits_ally") }] > 0.0, |x| x[const { idx("protect") }] > 0.0) as u8 as f32;
    out
}

pub const fn idx(name: &str) -> usize {
    let a = name.as_bytes();
    let mut i = 0;
    while i < N {
        let b = NAMES[i].as_bytes();
        let mut j = 0;
        while a.len() == b.len() && j < a.len() && a[j] == b[j] {
            j += 1;
        }
        if a.len() == b.len() && j == a.len() {
            return i;
        }
        i += 1;
    }
    panic!("no such feature")
}

/// The option scores with learned species and move embeddings beside the features (`fit_human_emb.py`): score =
/// u . z + v . tanh(W [z, e_move, e_species] + b) + e_species . e'_move. Species and moves past the tables' ends get
/// zero vectors.
pub struct OptionEmb {
    pub mean: Vec<f32>,
    pub std: Vec<f32>,
    pub u: Vec<f32>,
    /// (N + 1 + 2 dim) x hidden, row-major
    pub w: Vec<f32>,
    pub b: Vec<f32>,
    pub v: Vec<f32>,
    pub dim: usize,
    pub species: Vec<f32>,
    pub moves: Vec<f32>,
    pub moves2: Vec<f32>,
    /// More tables (since Dec 22), read with `option_ids`: the species aimed at, the ally's, the foes' (summed), the
    /// user's item; after the species' embedding in `w`'s inputs.
    pub more: Option<[Vec<f32>; 4]>,
    /// Worked out once as the model loads, so that an option costs only what it doesn't share and isn't 0. The
    /// embeddings already through `w` (rows of the hidden layer's width): species, moves, then `more`'s tables.
    pub species_w: Vec<f32>,
    pub moves_w: Vec<f32>,
    pub more_w: [Vec<f32>; 4],
    /// `u` and `w`'s feature rows over `std`, and what an option whose features are all 0 gets (its `u . z` and `b + W z`).
    pub u_s: Vec<f32>,
    pub w_s: Vec<f32>,
    pub lin0: f32,
    pub b0: Vec<f32>,
    /// A second layer that compares the slot's options (since Dec 23): see `Pool`.
    pub pool: Option<Pool>,
    /// Who chooses: a shift of the hidden layer and of `u` for each player known by name (`set_who`), since Dec 23.
    pub who: Vec<Who>,
}

/// What a player known by name does to the scores: their name (a hash; "people" and "ladder" for players at large), the
/// hidden layer's shift, `u`'s shift over `std` and what an option of all-0 features gets from it.
pub struct Who {
    pub name: String,
    pub h: Vec<f32>,
    pub u_s: Vec<f32>,
    pub lin0: f32,
}

/// The layer over `tanh(W z + b)` that sees all of a slot's options: q = relu(A h + a) of each, their maximum and mean;
/// an option's score gains w . relu(B [h, max, mean] + b2).
pub struct Pool {
    pub p: usize,
    /// hidden x p, (hidden + 2 p) x p, row-major by input
    pub a: Vec<f32>,
    pub a_b: Vec<f32>,
    pub b: Vec<f32>,
    pub b_b: Vec<f32>,
    pub w: Vec<f32>,
}

impl Pool {
    fn from_json(v: &serde_json::Value, h: usize) -> Option<Pool> {
        let m = Pool { p: v.get("a")?.as_array()?.len(), a: fmat(v.get("A")?)?, a_b: fvec(v.get("a")?)?, b: fmat(v.get("B")?)?, b_b: fvec(v.get("bb")?)?, w: fvec(v.get("w2")?)? };
        let p = m.p;
        (m.a.len() == h * p && m.b.len() == (h + 2 * p) * p && m.b_b.len() == p && m.w.len() == p).then_some(m)
    }

    /// Adds each option's part to `out`; `hs`: the options' hidden layers, one after the other.
    #[inline(always)]
    fn add_to(&self, hs: &[f32], h: usize, out: &mut [f32]) {
        let (p, n) = (self.p, out.len());
        let (mut mx, mut mean) = (vec![0f32; p], vec![0f32; p]);
        let mut q = vec![0f32; p];
        for j in 0..n {
            q.copy_from_slice(&self.a_b);
            add_rows(&mut q, &self.a, &hs[j * h..(j + 1) * h]);
            for k in 0..p {
                let x = q[k].max(0.0);
                mx[k] = mx[k].max(x);
                mean[k] += x / n as f32;
            }
        }
        let mut base = self.b_b.clone();
        for k in 0..p {
            add(&mut base, &self.b[(h + k) * p..(h + k + 1) * p], mx[k]);
            add(&mut base, &self.b[(h + p + k) * p..(h + p + k + 1) * p], mean[k]);
        }
        for (j, o) in out.iter_mut().enumerate() {
            q.copy_from_slice(&base);
            add_rows(&mut q, &self.b[..h * p], &hs[j * h..(j + 1) * h]);
            *o += q.iter().zip(&self.w).map(|(a, w)| a.max(0.0) * w).sum::<f32>();
        }
    }
}

thread_local! {
    /// Who plays each side, for `OptionEmb::who`: a name it may know, None for people at large.
    static WHO: std::cell::RefCell<[Option<String>; 2]> = const { std::cell::RefCell::new([None, None]) };
}

/// Who plays each side on this thread, and the same for a thread that works for another (`put_who`).
pub fn who() -> [Option<String>; 2] {
    WHO.with(|w| w.borrow().clone())
}

pub fn put_who(who: [Option<String>; 2]) {
    WHO.with(|w| *w.borrow_mut() = who);
}

/// Says who plays `side` on this thread, for a model that knows some players by name (None: nobody it knows).
pub fn set_who(side: usize, name: Option<&str>) {
    WHO.with(|w| w.borrow_mut()[side] = name.map(|x| x.to_string()));
}

/// tanh within 1e-4, in a form the compiler can vectorize (the library's is most of a score's time).
#[inline(always)]
fn tanh(x: f32) -> f32 {
    let x = x.clamp(-4.97, 4.97);
    let q = x * x;
    x * (135135.0 + q * (17325.0 + q * (378.0 + q))) / (135135.0 + q * (62370.0 + q * (3150.0 + q * 28.0)))
}

/// `t` (rows of `dim`) times the `dim` rows of `w` (width `h`) from input `at` on.
fn through(t: &[f32], dim: usize, w: &[f32], at: usize, h: usize) -> Vec<f32> {
    let mut out = vec![0f32; t.len() / dim * h];
    for (e, o) in t.chunks_exact(dim).zip(out.chunks_exact_mut(h)) {
        for (k, &x) in e.iter().enumerate().filter(|(_, x)| **x != 0.0) {
            add(o, &w[(at + k) * h..(at + k + 1) * h], x);
        }
    }
    out
}

#[inline(always)]
fn add(o: &mut [f32], row: &[f32], x: f32) {
    for (a, r) in o.iter_mut().zip(row) {
        *a += r * x;
    }
}

/// `o` += `x` (one weight a row) times `m` (rows of `o`'s width).
fn add_rows(o: &mut [f32], m: &[f32], x: &[f32]) {
    assert!(m.len() >= x.len() * o.len());
    #[cfg(target_arch = "x86_64")]
    if std::arch::is_x86_feature_detected!("avx2") {
        return unsafe { add_rows_avx2(o, m, x) };
    }
    for (k, &x) in x.iter().enumerate() {
        add(o, &m[k * o.len()..(k + 1) * o.len()], x);
    }
}

/// The same sums in the same order, 32 columns at a time, so that they stay in registers.
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx2")]
unsafe fn add_rows_avx2(o: &mut [f32], m: &[f32], x: &[f32]) {
    use std::arch::x86_64::*;
    let p = o.len();
    let mut at = 0;
    while at + 32 <= p {
        let to = o.as_mut_ptr().add(at);
        let mut s = [_mm256_loadu_ps(to), _mm256_loadu_ps(to.add(8)), _mm256_loadu_ps(to.add(16)), _mm256_loadu_ps(to.add(24))];
        let mut r = m.as_ptr().add(at);
        for &x in x {
            let v = _mm256_set1_ps(x);
            s[0] = _mm256_add_ps(s[0], _mm256_mul_ps(v, _mm256_loadu_ps(r)));
            s[1] = _mm256_add_ps(s[1], _mm256_mul_ps(v, _mm256_loadu_ps(r.add(8))));
            s[2] = _mm256_add_ps(s[2], _mm256_mul_ps(v, _mm256_loadu_ps(r.add(16))));
            s[3] = _mm256_add_ps(s[3], _mm256_mul_ps(v, _mm256_loadu_ps(r.add(24))));
            r = r.wrapping_add(p);
        }
        for (k, s) in s.into_iter().enumerate() {
            _mm256_storeu_ps(to.add(8 * k), s);
        }
        at += 32;
    }
    if at < p {
        for (k, &x) in x.iter().enumerate() {
            add(&mut o[at..], &m[k * p + at..(k + 1) * p], x);
        }
    }
}

impl OptionEmb {
    fn from_json(v: &serde_json::Value) -> Option<OptionEmb> {
        let dim = v.get("dim")?.as_u64()? as usize;
        let hid = v.get("b")?.as_array()?.len();
        let mut m = OptionEmb {
            species_w: vec![],
            moves_w: vec![],
            more_w: Default::default(),
            u_s: vec![],
            w_s: vec![],
            lin0: 0.0,
            b0: vec![],
            pool: None,
            who: vec![],
            mean: widen(fvec(v.get("mean")?)?, N_V1 + 1, 1, 0.0),
            std: widen(fvec(v.get("std")?)?, N_V1 + 1, 1, 1.0),
            u: widen(fvec(v.get("u")?)?, N_V1 + 1, 1, 0.0),
            w: widen(fmat(v.get("W")?)?, N_V1 + 1 + 2 * dim, hid, 0.0),
            b: fvec(v.get("b")?)?,
            v: fvec(v.get("v")?)?,
            dim,
            species: fmat(v.get("species")?)?,
            moves: fmat(v.get("moves")?)?,
            moves2: fmat(v.get("moves2")?)?,
            more: match (v.get("aimed"), v.get("ally"), v.get("foes"), v.get("items")) {
                (Some(a), Some(b), Some(c), Some(d)) => Some([fmat(a)?, fmat(b)?, fmat(c)?, fmat(d)?]),
                _ => None,
            },
        };
        let d = N + 1;
        let h = m.b.len();
        if !(m.mean.len() == d && m.std.len() == d && m.u.len() == d && m.w.len() == (d + if m.more.is_some() { 6 } else { 2 } * dim) * h && m.v.len() == h) {
            return None;
        }
        m.moves_w = through(&m.moves, dim, &m.w, d, h);
        m.species_w = through(&m.species, dim, &m.w, d + dim, h);
        if let Some(t) = &m.more {
            m.more_w = [0, 1, 2, 3].map(|k| through(&t[k], dim, &m.w, d + (2 + k) * dim, h));
        }
        m.u_s = m.u.iter().zip(&m.std).map(|(u, s)| u / s).collect();
        m.w_s = (0..d * h).map(|i| m.w[i] / m.std[i / h]).collect();
        m.lin0 = -(0..d).map(|i| m.u_s[i] * m.mean[i]).sum::<f32>();
        m.b0 = (0..h).map(|k| (m.b[k] as f64 - (0..d).map(|i| m.w_s[i * h + k] as f64 * m.mean[i] as f64).sum::<f64>()) as f32).collect();
        m.pool = match v.get("A") {
            Some(_) => Some(Pool::from_json(v, h)?),
            None => None,
        };
        for w in v.get("who").and_then(|x| x.as_array()).into_iter().flatten() {
            let (dh, u) = (fvec(w.get("h")?)?, fvec(w.get("u")?)?);
            if dh.len() != h || u.len() != d {
                return None;
            }
            let u_s: Vec<f32> = u.iter().zip(&m.std).map(|(u, s)| u / s).collect();
            let lin0 = -(0..d).map(|i| u_s[i] * m.mean[i]).sum::<f32>();
            m.who.push(Who { name: w.get("name")?.as_str()?.to_string(), h: dh, u_s, lin0 });
        }
        Some(m)
    }

    /// The player on `side` as this model knows them: by name, an unknown name as "ladder" (the ladder's others),
    /// nobody named as the first of the list.
    fn who(&self, side: usize) -> Option<&Who> {
        let first = self.who.first()?;
        WHO.with(|w| match &w.borrow()[side] {
            None => Some(first),
            Some(n) => self.who.iter().find(|x| x.name == *n).or_else(|| self.who.iter().find(|x| x.name == "ladder")).or(Some(first)),
        })
    }

    fn row<'a>(t: &'a [f32], i: usize, dim: usize) -> Option<&'a [f32]> {
        t.get(i * dim..(i + 1) * dim)
    }

    /// The scores of a slot's options: their features, move rates, moves, and `option_ids`. What they share goes
    /// through the first layer once.
    fn scores(&self, xs: &[[f32; N]], rates: &[f32], sp: SpeciesId, mvs: &[i32], exs: &[[usize; 5]], side: usize) -> Vec<f32> {
        #[cfg(target_arch = "x86_64")]
        if std::arch::is_x86_feature_detected!("avx2") {
            // the same sums, eight at a time instead of four (no fused multiply-add: that would round differently)
            return unsafe { self.scores_avx2(xs, rates, sp, mvs, exs, side) };
        }
        self.scores_in(xs, rates, sp, mvs, exs, side)
    }

    #[cfg(target_arch = "x86_64")]
    #[target_feature(enable = "avx2")]
    unsafe fn scores_avx2(&self, xs: &[[f32; N]], rates: &[f32], sp: SpeciesId, mvs: &[i32], exs: &[[usize; 5]], side: usize) -> Vec<f32> {
        self.scores_in(xs, rates, sp, mvs, exs, side)
    }

    #[inline(always)]
    fn scores_in(&self, xs: &[[f32; N]], rates: &[f32], sp: SpeciesId, mvs: &[i32], exs: &[[usize; 5]], side: usize) -> Vec<f32> {
        let h = self.b.len();
        let dim = self.dim;
        let row = |i: usize| &self.w_s[i * h..(i + 1) * h];
        let mut base = self.b0.clone();
        if let Some(t) = Self::row(&self.species_w, sp as usize, h) {
            add(&mut base, t, 1.0);
        }
        let es = Self::row(&self.species, sp as usize, dim);
        // the ally, the two foes and the item are the slot's, not the option's
        if let Some(ex) = exs.first() {
            for (k, table) in [(1, 1), (2, 2), (3, 2), (4, 3)] {
                if let Some(t) = Self::row(&self.more_w[table], ex[k], h) {
                    add(&mut base, t, 1.0);
                }
            }
        }
        let who = self.who(side);
        if let Some(w) = who {
            add(&mut base, &w.h, 1.0);
        }
        let us = |i: usize| self.u_s[i] + who.map_or(0.0, |w| w.u_s[i]);
        // features every option has alike (0 adds nothing: `b0` has it)
        let mut lin = self.lin0 + who.map_or(0.0, |w| w.lin0);
        let mut own = [0usize; N + 1];
        let mut n = 0;
        for i in 0..=N {
            let at = |j: usize| if i < N { xs[j][i] } else { rates[j] };
            let v = at(0);
            let mut same = true;
            for j in 1..xs.len() {
                same &= at(j) == v;
            }
            if !same {
                own[n] = i;
                n += 1;
            } else if v != 0.0 {
                lin += us(i) * v;
                add(&mut base, row(i), v);
            }
        }
        let mut acc = vec![0f32; h];
        let mut all = Vec::with_capacity(xs.len());
        let mut hs = Vec::with_capacity(if self.pool.is_some() { xs.len() * h } else { 0 });
        // plain loops: a closure handed to an iterator would lose the wide instructions
        for j in 0..xs.len() {
            acc.copy_from_slice(&base);
            let mut out = lin;
            for &i in &own[..n] {
                let v = if i < N { xs[j][i] } else { rates[j] };
                if v != 0.0 {
                    out += us(i) * v;
                    add(&mut acc, row(i), v);
                }
            }
            let mi = (mvs[j] + 8).max(0) as usize;
            for t in [Self::row(&self.moves_w, mi, h), Self::row(&self.more_w[0], exs[j][0], h)].into_iter().flatten() {
                add(&mut acc, t, 1.0);
            }
            if self.pool.is_some() {
                for a in acc.iter_mut() {
                    *a = tanh(*a);
                }
                hs.extend_from_slice(&acc);
                let mut sum = [0f32; 8];
                for (a, v) in acc.chunks_exact(8).zip(self.v.chunks_exact(8)) {
                    for k in 0..8 {
                        sum[k] += a[k] * v[k];
                    }
                }
                for k in h / 8 * 8..h {
                    sum[k % 8] += acc[k] * self.v[k];
                }
                out += sum.iter().sum::<f32>();
                if let (Some(es), Some(e2)) = (es, Self::row(&self.moves2, mi, dim)) {
                    out += es.iter().zip(e2).map(|(a, b)| a * b).sum::<f32>();
                }
                all.push(out);
                continue;
            }
            let mut sum = [0f32; 8];
            for (a, v) in acc.chunks_exact(8).zip(self.v.chunks_exact(8)) {
                for k in 0..8 {
                    sum[k] += tanh(a[k]) * v[k];
                }
            }
            for k in h / 8 * 8..h {
                sum[k % 8] += tanh(acc[k]) * self.v[k];
            }
            out += sum.iter().sum::<f32>();
            if let (Some(es), Some(e2)) = (es, Self::row(&self.moves2, mi, dim)) {
                out += es.iter().zip(e2).map(|(a, b)| a * b).sum::<f32>();
            }
            all.push(out);
        }
        if let Some(q) = &self.pool {
            q.add_to(&hs, h, &mut all);
        }
        all
    }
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
        let hid = f("b")?.len();
        let m = OptionMlp {
            mean: widen(f("mean")?, N_V1 + 1, 1, 0.0),
            std: widen(f("std")?, N_V1 + 1, 1, 1.0),
            u: widen(f("u")?, N_V1 + 1, 1, 0.0),
            w: widen(f("W")?, N_V1 + 1, hid, 0.0),
            b: f("b")?,
            v: f("v")?,
        };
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
/// The team preview model (`preview_net`, tools/train/fit_preview.py): scores each bring and lead from both teams'
/// species and the side's items, with lead-pair and brought-pair terms.
pub struct PreviewNet {
    d: usize,
    e: HashMap<SpeciesId, (Vec<f32>, Vec<f32>, f32, f32)>,
    unk: (Vec<f32>, Vec<f32>, f32, f32),
    items: HashMap<ItemId, Vec<f32>>,
    no_item: Vec<f32>,
    a_w: Vec<f32>, // d x 4d, row-major
    a_b: Vec<f32>,
    wl: Vec<f32>,
    wb: Vec<f32>,
    p: Vec<f32>, // d x d
    r: Vec<f32>,
}

thread_local! {
    /// Set: the preview search (`preview::preview_search`) reads `preview_net` too; otherwise it reads the
    /// per-species rates, which played as well (docs/ENGINE.md, Dec 17).
    pub static PREVIEW_NET_IN_SEARCH: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
    /// Set by a player that wants the option scores without `emb` in this thread (A/B tests in one process).
    pub static EMB_OFF: std::cell::Cell<bool> = const { std::cell::Cell::new(false) };
}

/// The species the logs file a Pokémon under: the dex's base species (Floette for Floette-Eternal).
fn log_species(sp: SpeciesId) -> SpeciesId {
    let d = dex();
    let b = &d.sp(sp).base_species;
    if b.is_empty() {
        sp
    } else {
        d.species_id(b).unwrap_or(sp)
    }
}

/// A V1 model's table (`rows` rows of `width`) with rows of `pad` for the features added since, after its N_V1 first;
/// a table of any other size as it is.
fn widen(mut t: Vec<f32>, rows: usize, width: usize, pad: f32) -> Vec<f32> {
    if t.len() == rows * width {
        let at = N_V1 * width;
        t.splice(at..at, std::iter::repeat(pad).take((N - N_V1) * width));
    }
    t
}

fn fvec(v: &serde_json::Value) -> Option<Vec<f32>> {
    v.as_array()?.iter().map(|x| x.as_f64().map(|y| y as f32)).collect()
}

fn fmat(v: &serde_json::Value) -> Option<Vec<f32>> {
    let mut out = vec![];
    for row in v.as_array()? {
        out.extend(fvec(row)?);
    }
    Some(out)
}

impl PreviewNet {
    pub fn from_json(v: &serde_json::Value) -> Option<PreviewNet> {
        let d = v.get("dim")?.as_u64()? as usize;
        let ent = |x: &serde_json::Value| -> Option<(Vec<f32>, Vec<f32>, f32, f32)> {
            Some((fvec(x.get("e")?)?, fvec(x.get("f")?)?, x.get("bl")?.as_f64()? as f32, x.get("bb")?.as_f64()? as f32))
        };
        let dx = dex();
        let mut e = HashMap::new();
        for (k, x) in v.get("species")?.as_object()? {
            if let Some(sp) = dx.species_id(k) {
                e.insert(sp, ent(x)?);
            }
        }
        let mut items = HashMap::new();
        let mut no_item = vec![0.0; d];
        for (k, x) in v.get("items")?.as_object()? {
            if k.is_empty() {
                no_item = fvec(x)?;
            } else if let Some(it) = dx.item_id(k) {
                items.insert(it, fvec(x)?);
            }
        }
        let net = PreviewNet {
            d,
            e,
            unk: ent(v.get("unknown")?)?,
            items,
            no_item,
            a_w: fmat(v.get("A")?)?,
            a_b: fvec(v.get("a")?)?,
            wl: fvec(v.get("wl")?)?,
            wb: fvec(v.get("wb")?)?,
            p: fmat(v.get("P")?)?,
            r: fmat(v.get("R")?)?,
        };
        (net.a_w.len() == 4 * d * d && net.p.len() == d * d && net.r.len() == d * d).then_some(net)
    }

    /// Scores of `options` for `side`'s preview (None unless both sides have six).
    pub fn scores(&self, b: &Battle, side: usize, options: &[TeamChoice]) -> Option<Vec<f32>> {
        let (me, them) = (&b.sides[side], &b.sides[1 - side]);
        if me.n != 6 || them.n != 6 {
            return None;
        }
        let d = self.d;
        let get = |sp: SpeciesId| self.e.get(&log_species(sp)).unwrap_or(&self.unk);
        let mut c = vec![0f32; d];
        let mut t = vec![0f32; d];
        for i in 0..6 {
            let (_, f, _, _) = get(them.mons[i].base_species);
            let (e, _, _, _) = get(me.mons[i].base_species);
            for k in 0..d {
                c[k] += f[k] / 6.0;
                t[k] += e[k] / 6.0;
            }
        }
        let mut h = vec![vec![0f32; d]; 6];
        let mut ul = [0f32; 6];
        let mut ub = [0f32; 6];
        for i in 0..6 {
            let m = &me.mons[i];
            let (e, _, bl, bb) = get(m.base_species);
            let g = if m.item == NO_ITEM { &self.no_item } else { self.items.get(&m.item).unwrap_or(&self.no_item) };
            for o in 0..d {
                let row = &self.a_w[o * 4 * d..(o + 1) * 4 * d];
                let mut z = self.a_b[o];
                for k in 0..d {
                    z += row[k] * e[k] + row[d + k] * g[k] + row[2 * d + k] * c[k] + row[3 * d + k] * t[k];
                }
                h[i][o] = z.tanh();
            }
            ul[i] = bl + (0..d).map(|k| self.wl[k] * h[i][k]).sum::<f32>();
            ub[i] = bb + (0..d).map(|k| self.wb[k] * h[i][k]).sum::<f32>();
        }
        let quad = |m: &[f32], x: &[f32], y: &[f32]| -> f32 {
            let mut s = 0.0;
            for i in 0..d {
                let mut r = 0.0;
                for j in 0..d {
                    r += m[i * d + j] * y[j];
                }
                s += x[i] * r;
            }
            s
        };
        let mut pp = [[0f32; 6]; 6];
        let mut rr = [[0f32; 6]; 6];
        for i in 0..6 {
            for j in i + 1..6 {
                pp[i][j] = 0.5 * (quad(&self.p, &h[i], &h[j]) + quad(&self.p, &h[j], &h[i]));
                rr[i][j] = 0.5 * (quad(&self.r, &h[i], &h[j]) + quad(&self.r, &h[j], &h[i]));
                pp[j][i] = pp[i][j];
                rr[j][i] = rr[i][j];
            }
        }
        Some(
            options
                .iter()
                .map(|o| {
                    let x = o.0.map(|v| v as usize);
                    let mut s = ul[x[0]] + ul[x[1]] + ub[x[2]] + ub[x[3]] + pp[x[0]][x[1]];
                    for a in 0..4 {
                        for bq in a + 1..4 {
                            s += rr[x[a]][x[bq]];
                        }
                    }
                    s
                })
                .collect(),
        )
    }
}

/// The chance that a move left no record, a logistic fit on 14,014 choices of our ladder's opponents and 18,000 of
/// people's (Dec 25; log loss on the other set better by 0.010 +- 0.002 and 0.014 +- 0.002): a constant, how many hit it
/// before it moves (at most 2), at least one, the share of its HP they take (at most 2), all of it, its HP, a priority
/// move, the foes in play. See `HumanModel::seldom_seen`.
const UNSEEN: [f32; 8] = [-1.336, 0.943, 0.853, 0.396, -0.126, -0.64, -2.611, -1.747];

pub struct HumanModel {
    pub dmg: Dmg,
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
    /// When present (`emb`), scores the options in place of `mlp` (`$VGC_HUMAN_EMB=0` ignores it).
    pub emb: Option<OptionEmb>,
    /// When present (`preview_net`), the team preview model in place of `preview`'s rates.
    pub preview_net: Option<PreviewNet>,
    /// what the choices nobody saw were (`seldom_seen`; `"unseen"` in the file)
    unseen: Option<[f32; 8]>,
}

fn move_key(name: &str) -> Option<i32> {
    match name {
        "switch" => Some(-1),
        "pass" => Some(-2),
        "struggle" => Some(-3),
        _ => dex().move_id(name).map(|m| m as i32),
    }
}

thread_local! {
    /// A player's own human model for this thread (spec `hm=PATH`, A/B tests in one process), over `model()`'s.
    pub static MODEL_OVERRIDE: std::cell::Cell<Option<&'static HumanModel>> = const { std::cell::Cell::new(None) };
}

/// Loads a human model file for a player that brings its own; leaked, as players live for the process.
pub fn load_model(path: &str) -> Option<&'static HumanModel> {
    // once per file: players are made anew for every game
    static LOADED: std::sync::Mutex<Vec<(String, &'static HumanModel)>> = std::sync::Mutex::new(Vec::new());
    let mut l = LOADED.lock().unwrap();
    if let Some(x) = l.iter().find(|x| x.0 == path) {
        return Some(x.1);
    }
    let m: &'static HumanModel = Box::leak(Box::new(HumanModel::load(path)?));
    l.push((path.to_string(), m));
    Some(m)
}

/// The model in `data/human_policy.json` (or `$VGC_HUMAN`), loaded once; a thread's override first.
pub fn model() -> Option<&'static HumanModel> {
    if let Some(m) = MODEL_OVERRIDE.with(|m| m.get()) {
        return Some(m);
    }
    static M: OnceLock<Option<HumanModel>> = OnceLock::new();
    M.get_or_init(|| {
        match std::env::var("VGC_HUMAN") {
            Ok(path) => HumanModel::load(&path),
            // the repository's file, else the policy built in (WebAssembly has no files)
            Err(_) => HumanModel::load(&format!("{}/data/human_policy.json", env!("CARGO_MANIFEST_DIR")))
                .or_else(|| HumanModel::from_str(include_str!("../../data/human_policy.json"))),
        }
    })
    .as_ref()
}

impl HumanModel {
    /// A file; with "+unseen" after its name, corrected for the choices no record tells (`seldom_seen`).
    pub fn load(path: &str) -> Option<HumanModel> {
        let (file, unseen) = path.strip_suffix("+unseen").map_or((path, false), |p| (p, true));
        let mut m = HumanModel::from_str(&std::fs::read_to_string(file).ok()?)?;
        if unseen {
            m.unseen = m.unseen.or(Some(UNSEEN));
        }
        Some(m)
    }

    pub fn from_str(text: &str) -> Option<HumanModel> {
        let v: serde_json::Value = serde_json::from_str(text).ok()?;
        let a = v.get("w")?.as_array()?;
        if a.len() != N && a.len() != N_V1 {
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
            dmg: if v.get("dmg").and_then(|x| x.as_u64()) == Some(2) { Dmg::V2 } else { Dmg::V1 },
            mlp: v.get("mlp").and_then(OptionMlp::from_json),
            emb: v
                .get("emb")
                .filter(|_| std::env::var("VGC_HUMAN_EMB").map_or(true, |x| x != "0"))
                .and_then(OptionEmb::from_json),
            preview_net: v.get("preview_net").and_then(PreviewNet::from_json),
            preview,
            w_pair,
            w,
            w_rate: v.get("w_rate").and_then(|x| x.as_f64()).unwrap_or(0.0) as f32,
            base_rate: v.get("base_rate").and_then(|x| x.as_f64()).unwrap_or(-1.5) as f32,
            rates,
            move_rates,
            unseen: v.get("unseen").and_then(|x| x.as_array()).and_then(|x| {
                let w: Vec<f32> = x.iter().map_while(|x| x.as_f64().map(|x| x as f32)).collect();
                w.try_into().ok()
            }),
        })
    }

    /// 1 / P(seen) of one option, from its features: how much likelier it is than records say. A Pokémon knocked out (or
    /// flinched) before it moved left no record of its choice, and nearly every such choice was an attack: Protect goes
    /// first, and so does a switch. So the model, fitted on the choices that were seen, expects too much Protect of a
    /// Pokémon in danger. The chance of not being seen: `unseen`, a logistic fit on who hits it first, how hard, its HP
    /// and the move's priority (`UNSEEN`).
    fn seldom_seen(&self, o: &SlotChoice, f: &[f32; N]) -> f32 {
        const AT: [usize; 6] = [idx("ctx_hit_first"), idx("ctx_hit_sum"), idx("ctx_hp"), idx("priority"), idx("ctx_foes"), idx("protect")];
        let Some(w) = &self.unseen else { return 1.0 };
        if !matches!(o, SlotChoice::Move { .. }) || f[AT[5]] > 0.0 {
            return 1.0;
        }
        let (first, sum) = (f[AT[0]], f[AT[1]].clamp(0.0, 2.0));
        let on = |x: bool| x as u8 as f32;
        let x = [1.0, first.min(2.0), on(first >= 1.0), sum, on(f[AT[1]] >= 1.0), f[AT[2]], on(f[AT[3]] > 0.0), f[AT[4]]];
        let z: f32 = x.iter().zip(w).map(|(a, b)| a * b).sum();
        1.0 / (1.0 - (1.0 / (1.0 + (-z).exp())).min(0.95))
    }

    /// What a Pokémon whose choice left no record chose: the model's chance of each option times that of its not being seen.
    pub fn probs_unseen(&self, b: &Battle, p: Pos, opts: &[SlotChoice]) -> Vec<f32> {
        let (q, f) = self.probs_and_features(b, p, opts);
        let mut out: Vec<f32> = q.iter().zip(opts).zip(&f).map(|((q, o), f)| q * (self.seldom_seen(o, f) - 1.0)).collect();
        let z: f32 = out.iter().sum();
        if z > 0.0 {
            out.iter_mut().for_each(|x| *x /= z);
        }
        out
    }

    /// `joint_probs` as the records have it (`q`, a side's joint `choices`): without the correction for choices unseen.
    pub fn as_recorded(&self, b: &Battle, side: usize, choices: &[Choice], q: &[f32]) -> Vec<f32> {
        self.corrected(b, side, choices, q, false)
    }

    /// And with it, from chances as the records have them (the second look's).
    pub fn with_unseen(&self, b: &Battle, side: usize, choices: &[Choice], q: &[f32]) -> Vec<f32> {
        self.corrected(b, side, choices, q, true)
    }

    fn corrected(&self, b: &Battle, side: usize, choices: &[Choice], q: &[f32], more: bool) -> Vec<f32> {
        if self.unseen.is_none() {
            return q.to_vec();
        }
        let mut at = [[1f32; 64]; 2];
        for slot in 0..2 {
            let p = Pos::new(side, slot);
            if !b.is_active_alive(p) {
                continue;
            }
            let opts = b.slot_options(side, slot, false);
            if opts.len() < 2 {
                continue;
            }
            for (o, f) in opts.iter().zip(option_features(b, p, &opts, self.dmg)) {
                at[slot][slot_key(o)] = self.seldom_seen(o, &f);
            }
        }
        let mut out: Vec<f32> = choices
            .iter()
            .zip(q)
            .map(|(c, q)| {
                let k = at[0][slot_key(&c.slots[0])] * at[1][slot_key(&c.slots[1])];
                if more { q * k } else { q / k }
            })
            .collect();
        let z: f32 = out.iter().sum();
        if z > 0.0 {
            out.iter_mut().for_each(|x| *x /= z);
        }
        out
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
        let mu = (self.dmg == Dmg::V2).then(|| super::matchup::estimate(b));
        self.probs_with(b, p, opts, mu.as_ref())
    }

    fn probs_with(&self, b: &Battle, p: Pos, opts: &[SlotChoice], mu: Option<&super::matchup::Matchup>) -> (Vec<f32>, Vec<[f32; N]>) {
        let f = features_with(b, p, opts, self.dmg, mu);
        let m = b.m(p);
        let mvs: Vec<i32> = opts
            .iter()
            .map(|o| match *o {
                SlotChoice::Move { slot, .. } if slot < 4 => m.moves[slot as usize] as i32,
                SlotChoice::Move { .. } => -3,
                SlotChoice::Switch(_) => -1,
                SlotChoice::Pass => -2,
            })
            .collect();
        let rates: Vec<f32> = mvs.iter().map(|&mv| self.rate(m.base_species, mv)).collect();
        let s: Vec<f32> = if let Some(e) = self.emb.as_ref().filter(|_| !EMB_OFF.with(|f| f.get())) {
            let ids: Vec<[usize; 5]> = opts.iter().map(|o| option_ids(b, p, o)).collect();
            e.scores(&f, &rates, m.base_species, &mvs, &ids, p.side as usize)
        } else {
            f.iter()
                .zip(&rates)
                .map(|(x, &rate)| match &self.mlp {
                    Some(n) => n.score(x, rate),
                    None => x.iter().zip(self.w.iter()).map(|(a, b)| a * b).sum::<f32>() + self.w_rate * rate,
                })
                .collect()
        };
        let mx = s.iter().cloned().fold(f32::MIN, f32::max);
        let e: Vec<f32> = s.iter().map(|x| (x - mx).exp()).collect();
        let z: f32 = e.iter().sum();
        let mut q: Vec<f32> = e.iter().map(|x| x / z).collect();
        stall_shrink(b, p, opts, &mut q);
        with_openings(b, p, opts, &mut q);
        if b.turn >= 2 && b.request == RequestKind::Move {
            HABITS.with(|h| {
                if let Some((_, h)) = h.borrow().as_ref().filter(|h| h.0 == p.side as usize && h.1.turn == b.turn) {
                    h.apply(self, b, p, opts, &mut q);
                }
            });
        }
        (q, f)
    }

    /// The model's probability of each team preview choice of `side` (which two lead, which two follow).
    pub fn preview_probs(&self, b: &Battle, side: usize, options: &[TeamChoice]) -> Vec<f32> {
        self.preview_probs_with(b, side, options, true)
    }

    /// The preview search's view of the opponent's bring: `preview_net` only with `PREVIEW_NET_IN_SEARCH` set.
    pub fn preview_probs_search(&self, b: &Battle, side: usize, options: &[TeamChoice]) -> Vec<f32> {
        // `$VGC_PREVIEW_NET=1` (spec `pn`): the engine's preview search reads the network too
        static ENV: OnceLock<bool> = OnceLock::new();
        let env = *ENV.get_or_init(|| std::env::var("VGC_PREVIEW_NET").map(|x| x == "1").unwrap_or(false));
        self.preview_probs_with(b, side, options, env || PREVIEW_NET_IN_SEARCH.with(|f| f.get()))
    }

    fn preview_probs_with(&self, b: &Battle, side: usize, options: &[TeamChoice], use_net: bool) -> Vec<f32> {
        let net = if use_net { self.preview_net.as_ref() } else { None };
        if let Some(s) = net.and_then(|n| n.scores(b, side, options)) {
            let mx = s.iter().cloned().fold(f32::MIN, f32::max);
            let e: Vec<f32> = s.iter().map(|x| (x - mx).exp()).collect();
            let z: f32 = e.iter().sum();
            return e.iter().map(|x| x / z).collect();
        }
        let sd = &b.sides[side];
        let n = sd.n as usize;
        let r: Vec<[f32; 3]> =
            (0..n).map(|i| self.preview.get(&log_species(sd.mons[i].base_species)).copied().unwrap_or([-1.0986; 3])).collect();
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
    #[inline(never)]
    pub fn joint_probs(&self, b: &Battle, side: usize, choices: &[Choice]) -> Vec<f32> {
        let mut per: [(Vec<f32>, Vec<[f32; N]>); 2] = Default::default();
        // where each slot choice is among its slot's options (255: it isn't)
        let mut at = [[255u8; 64]; 2];
        let mu = (self.dmg == Dmg::V2).then(|| super::matchup::estimate(b));
        for slot in 0..2 {
            let p = Pos::new(side, slot);
            if !b.is_active_alive(p) {
                continue;
            }
            let opts = b.slot_options(side, slot, false);
            if opts.len() < 2 {
                continue;
            }
            for (i, o) in opts.iter().enumerate() {
                at[slot][slot_key(o)] = i as u8;
            }
            per[slot] = self.probs_with(b, p, &opts, mu.as_ref());
        }
        let none = [per[0].0.is_empty(), per[1].0.is_empty()];
        let pairs = !none[0] && !none[1] && self.w_pair.iter().any(|&x| x != 0.0);
        let mut out: Vec<f32> = choices
            .iter()
            .map(|c| {
                let i = [0, 1].map(|k| at[k][slot_key(&c.slots[k])] as usize);
                let mut x: f32 =
                    (0..2).map(|k| if none[k] { 1.0 } else { per[k].0.get(i[k]).map_or(0.0, |&q| q).max(1e-4) }).product();
                if pairs {
                    if let (Some(a), Some(bb)) = (per[0].1.get(i[0]), per[1].1.get(i[1])) {
                        let g = pair_features(&c.slots[0], &c.slots[1], a, bb);
                        x *= g.iter().zip(&self.w_pair).map(|(u, v)| u * v).sum::<f32>().exp();
                    }
                }
                if self.unseen.is_some() {
                    for k in 0..2 {
                        if let Some(f) = per[k].1.get(i[k]) {
                            x *= self.seldom_seen(&c.slots[k], f);
                        }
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

/// A slot choice as a number below 64: a move by slot, target (-2 to 2) and Mega Evolution, a switch, a pass.
fn slot_key(o: &SlotChoice) -> usize {
    match *o {
        SlotChoice::Move { slot, target, mega } => {
            debug_assert!(slot < 5 && (-2..=2).contains(&target));
            (slot as usize * 5 + (target + 2) as usize) * 2 + mega as usize
        }
        SlotChoice::Switch(i) => 50 + i as usize,
        SlotChoice::Pass => 63,
    }
}

impl HumanModel {
    /// What the model knows of each of a side's joint `choices`: the two options' features `which` added up, then the
    /// pair's features.
    pub fn joint_features(&self, b: &Battle, side: usize, choices: &[Choice], which: &[usize]) -> Vec<Vec<f32>> {
        let mut per: [HashMap<SlotChoice, [f32; N]>; 2] = [HashMap::new(), HashMap::new()];
        for slot in 0..2 {
            let p = Pos::new(side, slot);
            if b.is_active_alive(p) {
                let opts = b.slot_options(side, slot, false);
                let f = option_features(b, p, &opts, self.dmg);
                per[slot].extend(opts.into_iter().zip(f));
            }
        }
        choices
            .iter()
            .map(|c| {
                let x = [per[0].get(&c.slots[0]), per[1].get(&c.slots[1])];
                let mut f: Vec<f32> = which.iter().map(|&i| x.iter().flatten().map(|x| x[i]).sum()).collect();
                f.extend(match x {
                    [Some(a), Some(b)] => pair_features(&c.slots[0], &c.slots[1], a, b),
                    _ => [0.0; PN],
                });
                f
            })
            .collect()
    }
}

/// What this opponent did on turn 1 of earlier games with this team (the client's per-opponent memory, `oppOpenings` in
/// the state): regulars open the same way again and again. On our ladder games the model alone names their turn-1
/// choice 38% of the time, with this 53% (docs/ENGINE.md, Dec 22).
#[derive(Clone, Debug, Default)]
pub struct Openings {
    pub games: Vec<Opening>,
}

#[derive(Clone, Debug)]
pub struct Opening {
    /// their leads and ours, base species
    pub leads: [SpeciesId; 2],
    pub ours: [SpeciesId; 2],
    pub acts: Vec<(SpeciesId, OpeningAct)>,
}

#[derive(Copy, Clone, Debug, PartialEq)]
pub enum OpeningAct {
    /// The move, whom it was aimed at if the log says (one of ours, or their own side), and whether it Mega Evolved.
    Move { mv: MoveId, at: Option<OpeningTarget>, mega: bool },
    Switch(SpeciesId),
}

#[derive(Copy, Clone, Debug, PartialEq)]
pub enum OpeningTarget {
    Foe(SpeciesId),
    Own,
}

thread_local! {
    /// The opponent's side and its earlier openings, for this thread's searches.
    pub static OPENINGS: std::cell::RefCell<Option<(usize, Openings)>> = const { std::cell::RefCell::new(None) };
}

/// Games' weight against the model at each level: those with these leads of theirs, then those with these leads of
/// ours too.
const OPENING_PRIOR: [f32; 2] = [8.0, 1.5];

fn lead_pair(b: &Battle, side: usize) -> Option<[SpeciesId; 2]> {
    let a = b.sides[side].active;
    if a[0] as usize >= 6 || a[1] as usize >= 6 {
        return None;
    }
    Some([b.sides[side].mons[a[0] as usize].base_species, b.sides[side].mons[a[1] as usize].base_species])
}

fn same_pair(x: &[SpeciesId; 2], y: &[SpeciesId; 2]) -> bool {
    x == y || (x[0] == y[1] && x[1] == y[0])
}

impl Openings {
    /// `[{"l":[their leads],"b":[our leads],"a":[[species, move id | "switch:SPECIES", target species | "own" | "", mega]]}]`
    /// (`harness/opp_memory.js`, `openings`); what can't be read is left out.
    pub fn from_json(v: &serde_json::Value) -> Openings {
        let sp = |x: &serde_json::Value| dex().species_id(x.as_str()?);
        let pair = |x: &serde_json::Value| Some([sp(x.get(0)?)?, sp(x.get(1)?)?]);
        let game = |g: &serde_json::Value| {
            Some(Opening { leads: pair(g.get("l")?)?, ours: pair(g.get("b")?)?, acts: read_acts(g.get("a")?) })
        };
        Openings { games: v.as_array().into_iter().flatten().filter_map(game).collect() }
    }

    /// How many of the earlier games had `side`'s leads as they stand in `b`.
    pub fn seen(&self, b: &Battle, side: usize) -> usize {
        let Some(them) = lead_pair(b, side) else { return 0 };
        self.games.iter().filter(|g| same_pair(&g.leads, &them)).count()
    }

    /// `q`, the model's probabilities of the options of the Pokémon at `p` on turn 1, moved toward what it did in the
    /// earlier games with these leads.
    pub fn apply(&self, b: &Battle, p: Pos, opts: &[SlotChoice], q: &mut [f32]) {
        let (Some(them), Some(us)) = (lead_pair(b, p.side as usize), lead_pair(b, 1 - p.side as usize)) else { return };
        for (level, a) in OPENING_PRIOR.iter().enumerate() {
            let games = self.games.iter().filter(|g| same_pair(&g.leads, &them) && (level == 0 || same_pair(&g.ours, &us)));
            toward(b, p, opts, q, *a, games.map(|g| &g.acts[..]));
        }
    }
}

/// Whether `o`, a choice of the Pokémon at `p`, is what `a` says it did.
fn is_act(b: &Battle, p: Pos, a: &OpeningAct, o: &SlotChoice) -> bool {
    let foes = b.sides[1 - p.side as usize].active;
    let foe = |t: i8| foes.get(t as usize - 1).filter(|&&i| i < 6).map(|&i| b.sides[1 - p.side as usize].mons[i as usize].base_species);
    match (*a, *o) {
        (OpeningAct::Switch(s), SlotChoice::Switch(i)) => b.sides[p.side as usize].mons[i as usize].base_species == s,
        (OpeningAct::Move { mv, at, mega }, SlotChoice::Move { slot, target, mega: om }) if slot < 4 => {
            b.m(p).moves[slot as usize] == mv
                && mega == om
                && match target {
                    0 => true,
                    t if t < 0 => at == Some(OpeningTarget::Own),
                    t => at.is_some() && at == foe(t).map(OpeningTarget::Foe),
                }
        }
        _ => false,
    }
}

/// Moves `q` toward how often the Pokémon at `p` chose each of `opts` in `games` (each the acts of one turn), the model
/// weighing `a` games.
fn toward<'a>(b: &Battle, p: Pos, opts: &[SlotChoice], q: &mut [f32], a: f32, games: impl Iterator<Item = &'a [(SpeciesId, OpeningAct)]>) {
    let m = b.m(p);
    let hit = |a: &OpeningAct, o: &SlotChoice| is_act(b, p, a, o);
    let mut cnt = vec![0f32; opts.len()];
    for (_, act) in games.flatten().filter(|x| x.0 == m.base_species) {
        if let Some(i) = opts.iter().position(|o| hit(act, o)) {
            cnt[i] += 1.0;
        }
    }
    let n: f32 = cnt.iter().sum();
    if n > 0.0 {
        q.iter_mut().zip(&cnt).for_each(|(x, c)| *x = (a * *x + c) / (a + n));
    }
}

/// Our own turn 1s in earlier games against this opponent with the same six on both sides, oldest first, and how those
/// games ended (`ownOpenings` in the state, `harness/opp_memory.js`). Where both sides lead as they did then, what we
/// chose is worth more or less than the search thinks by about 17 points (one standard deviation; docs/ENGINE.md, Dec 23).
#[derive(Clone, Debug, Default)]
pub struct OwnOpenings {
    /// the four we have now
    pub four: Vec<SpeciesId>,
    pub games: Vec<OwnOpening>,
}

#[derive(Clone, Debug)]
pub struct OwnOpening {
    /// our leads (`ours`), theirs (`leads`) and what ours chose
    pub play: Opening,
    pub four: Vec<SpeciesId>,
    pub won: f32,
}

thread_local! {
    /// Our side and its earlier openings, for this thread's searches.
    pub static OWN_OPENINGS: std::cell::RefCell<Option<(usize, OwnOpenings)>> = const { std::cell::RefCell::new(None) };
}

impl OwnOpenings {
    // the standard deviations of a regression over the results, as `preview::OwnResults`': the pairing, our leads, the
    // four, both leads, each half of what we chose, and one game; and how much of it still holds a game later
    const PAIRING: f64 = 0.093;
    const LEAD: f64 = 0.09;
    const FOUR: f64 = 0.119;
    const BOTH: f64 = 0.05;
    const CHOSE: f64 = 0.16;
    const GAME: f64 = 0.45;
    const KEEP: f64 = 0.97;
    const MEAN: f64 = 0.49;

    /// `{"four": [species], "games": [{"l": [our leads], "b": [their leads], "f": [our four], "a": acts, "w": 1 | 0}]}`
    pub fn from_json(v: &serde_json::Value) -> OwnOpenings {
        let sp = |x: &serde_json::Value| dex().species_id(x.as_str()?);
        let list = |x: Option<&serde_json::Value>| -> Vec<SpeciesId> { x.and_then(|x| x.as_array()).into_iter().flatten().filter_map(sp).collect() };
        let pair = |x: Vec<SpeciesId>| Some([*x.first()?, *x.get(1)?]);
        let game = |g: &serde_json::Value| {
            let play = Opening { leads: pair(list(g.get("b")))?, ours: pair(list(g.get("l")))?, acts: read_acts(g.get("a")?) };
            Some(OwnOpening { play, four: list(g.get("f")), won: g.get("w")?.as_f64()? as f32 })
        };
        OwnOpenings { four: list(v.get("four")), games: v.get("games").and_then(|x| x.as_array()).into_iter().flatten().filter_map(game).collect() }
    }

    /// What the earlier games add to each of `side`'s choices on turn 1; None where none of them had these leads.
    pub fn bonus(&self, b: &Battle, side: usize, mine: &[Choice]) -> Option<Vec<f32>> {
        let (us, them) = (lead_pair(b, side)?, lead_pair(b, 1 - side)?);
        let now: Vec<bool> = self.games.iter().map(|g| same_pair(&g.play.ours, &us) && same_pair(&g.play.leads, &them)).collect();
        if !now.contains(&true) {
            return None;
        }
        let n = self.games.len();
        let share = |x: &[SpeciesId], y: &[SpeciesId]| x.iter().filter(|i| y.contains(i)).count() as f64 / 4.0;
        let acts = |x: &OwnOpening, y: &OwnOpening| x.play.acts.iter().filter(|a| y.play.acts.contains(a)).count() as f64 / 2.0;
        let mut k = vec![vec![0f64; n]; n];
        for i in 0..n {
            for j in 0..=i {
                let (x, y) = (&self.games[i], &self.games[j]);
                let lead = same_pair(&x.play.ours, &y.play.ours);
                let both = lead && same_pair(&x.play.leads, &y.play.leads);
                let mut a = Self::LEAD.powi(2) * lead as u8 as f64 + Self::FOUR.powi(2) * share(&x.four, &y.four);
                if both {
                    a += Self::BOTH.powi(2) + Self::CHOSE.powi(2) * acts(x, y);
                }
                k[i][j] = Self::PAIRING.powi(2) + a * Self::KEEP.powi((i - j) as i32) + if i == j { Self::GAME.powi(2) } else { 0.0 };
                k[j][i] = k[i][j];
            }
        }
        // K z = the results
        let mut z: Vec<f64> = self.games.iter().map(|g| g.won as f64 - Self::MEAN).collect();
        for i in 0..n {
            for r in i + 1..n {
                let f = k[r][i] / k[i][i];
                for c in i..n {
                    k[r][c] -= f * k[i][c];
                }
                z[r] -= f * z[i];
            }
        }
        for i in (0..n).rev() {
            let s: f64 = (i + 1..n).map(|c| k[i][c] * z[c]).sum();
            z[i] = (z[i] - s) / k[i][i];
        }
        let does = |c: &Choice, g: &OwnOpening| {
            (0..2)
                .filter(|&s| {
                    let p = Pos::new(side, s);
                    let who = b.m(p).base_species;
                    g.play.acts.iter().any(|(sp, a)| *sp == who && is_act(b, p, a, &c.slots[s]))
                })
                .count() as f64
                / 2.0
        };
        Some(
            mine.iter()
                .map(|c| (0..n).filter(|&j| now[j]).map(|j| Self::CHOSE.powi(2) * does(c, &self.games[j]) * Self::KEEP.powi((n - j) as i32) * z[j]).sum::<f64>() as f32)
                .collect(),
        )
    }
}

/// `OWN_OPENINGS`' bonus for each of `mine`, on `side`'s turn 1.
pub fn own_opening_bonus(b: &Battle, side: usize, mine: &[Choice]) -> Option<Vec<f32>> {
    if b.turn != 1 || b.request != RequestKind::Move {
        return None;
    }
    OWN_OPENINGS.with(|o| o.borrow().as_ref().filter(|o| o.0 == side).and_then(|o| o.1.bonus(b, side, mine)))
}

/// `[[species, move id | "switch:SPECIES", target species | "own" | "", mega], ...]`; what can't be read is left out.
fn read_acts(v: &serde_json::Value) -> Vec<(SpeciesId, OpeningAct)> {
    let act = |x: &serde_json::Value| {
        let what = x.get(1)?.as_str()?;
        let a = match what.strip_prefix("switch:") {
            Some(s) => OpeningAct::Switch(dex().species_id(s)?),
            None => OpeningAct::Move {
                mv: dex().move_id(what)?,
                at: match x.get(2).and_then(|t| t.as_str()).unwrap_or("") {
                    "" => None,
                    "own" => Some(OpeningTarget::Own),
                    t => Some(OpeningTarget::Foe(dex().species_id(t)?)),
                },
                mega: x.get(3).is_some_and(|m| m.as_bool() == Some(true) || m.as_i64() == Some(1)),
            },
        };
        Some((dex().species_id(x.get(0)?.as_str()?)?, a))
    };
    v.as_array().into_iter().flatten().filter_map(act).collect()
}

/// What this opponent chose from turn 2 on in earlier games (`oppHabits` in the state, `opp_memory.js`'s `habits`), for
/// turn `turn`.
#[derive(Clone, Debug, Default)]
pub struct Habits {
    pub turn: u16,
    /// per species: its choices in all, and how often it chose each move (None: a switch)
    pub moves: HashMap<SpeciesId, (f32, HashMap<Option<MoveId>, f32>)>,
    /// turn 2 of the games with these leads of theirs: whether ours were these too, and what they did
    pub second: Vec<(bool, Vec<(SpeciesId, OpeningAct)>)>,
}

thread_local! {
    /// The opponent's side and its habits, for this thread's searches.
    pub static HABITS: std::cell::RefCell<Option<(usize, Habits)>> = const { std::cell::RefCell::new(None) };
}

/// How many expected choices the model weighs against a move's own record, and the most the record moves it by; how many
/// games it weighs against turn 2 with these leads of theirs, then with ours too.
const HABIT_PRIOR: f32 = 4.0;
const HABIT_CAP: f32 = 4.0;
const SECOND_PRIOR: [f32; 2] = [40.0, 12.0];

impl Habits {
    /// `{"moves": {species: {move id | "sw": times}}, "t2": [{"s": 1 with the same leads of ours, "a": acts}]}`
    pub fn from_json(v: &serde_json::Value, turn: u16) -> Habits {
        let mut h = Habits { turn, ..Default::default() };
        for (sp, c) in v.get("moves").and_then(|x| x.as_object()).into_iter().flatten() {
            let (Some(sp), Some(c)) = (dex().species_id(sp), c.as_object()) else { continue };
            let e = h.moves.entry(sp).or_default();
            for (mv, n) in c {
                let n = n.as_f64().unwrap_or(0.0) as f32;
                let k = if mv == "sw" { None } else { Some(dex().move_id(mv)) };
                e.0 += n;
                match k {
                    None => *e.1.entry(None).or_default() += n,
                    Some(Some(id)) => *e.1.entry(Some(id)).or_default() += n,
                    Some(None) => {}
                }
            }
        }
        if turn == 2 {
            h.second = v
                .get("t2")
                .and_then(|x| x.as_array())
                .into_iter()
                .flatten()
                .map(|g| (g.get("s").and_then(|s| s.as_i64()) == Some(1), read_acts(g.get("a").unwrap_or(&serde_json::Value::Null))))
                .collect();
        }
        h
    }

    pub fn is_empty(&self) -> bool {
        self.moves.is_empty() && self.second.is_empty()
    }

    /// `q`, the model's probabilities of the options of the Pokémon at `p`: each move times how much more often than
    /// usual (`HumanModel::rates`) this opponent chose it, then, on turn 2, toward what it did then with these leads.
    fn apply(&self, hm: &HumanModel, b: &Battle, p: Pos, opts: &[SlotChoice], q: &mut [f32]) {
        let m = b.m(p);
        let k = ids();
        if let Some((n, c)) = self.moves.get(&m.base_species) {
            for (x, o) in q.iter_mut().zip(opts) {
                let mv = match *o {
                    // only possible right after coming in: its count says nothing about its chances
                    SlotChoice::Move { slot, .. } if slot < 4 && ![k.m_fakeout, k.m_firstimpression].contains(&m.moves[slot as usize]) => {
                        Some(m.moves[slot as usize])
                    }
                    SlotChoice::Switch(_) => None,
                    _ => continue,
                };
                let usual = n * hm.rate(m.base_species, mv.map_or(-1, |x| x as i32)).exp();
                let f = (c.get(&mv).copied().unwrap_or(0.0) + HABIT_PRIOR) / (usual + HABIT_PRIOR);
                *x *= f.clamp(1.0 / HABIT_CAP, HABIT_CAP);
            }
            let z: f32 = q.iter().sum();
            if z > 0.0 {
                q.iter_mut().for_each(|x| *x /= z);
            }
        }
        for (level, a) in SECOND_PRIOR.iter().enumerate() {
            toward(b, p, opts, q, *a, self.second.iter().filter(|g| level == 0 || g.0).map(|g| &g.1[..]));
        }
    }
}

/// The opponent's openings applied to one slot's probabilities, if there are any and this is their turn 1.
fn with_openings(b: &Battle, p: Pos, opts: &[SlotChoice], q: &mut [f32]) {
    if b.turn != 1 || b.request != RequestKind::Move {
        return;
    }
    OPENINGS.with(|o| {
        if let Some((side, op)) = o.borrow().as_ref() {
            if *side == p.side as usize {
                op.apply(b, p, opts, q);
            }
        }
    });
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

thread_local! {
    /// The Protect shrink for this thread (a player's own setting), over $VGC_STALL_SHRINK.
    pub static STALL_SHRINK: std::cell::Cell<Option<f32>> = const { std::cell::Cell::new(None) };
}

/// Moves `a` of the model's probability of the slot's stalling moves (Protect and kin) toward the ladder's base rate
/// for a Pokémon this threatened (10% under a 75% threat, 26% above), keeping their split. Ladder data (Dec 21): the
/// engine attacked the foes the model gave a low Protect chance, and those protected far more than predicted (33%
/// against 18%), while over all choices the model was calibrated: the search picks out the model's errors.
fn stall_shrink(b: &Battle, p: Pos, opts: &[SlotChoice], q: &mut [f32]) {
    let a = STALL_SHRINK.with(|c| c.get()).unwrap_or_else(|| {
        static A: std::sync::OnceLock<f32> = std::sync::OnceLock::new();
        *A.get_or_init(|| std::env::var("VGC_STALL_SHRINK").ok().and_then(|x| x.parse().ok()).unwrap_or(0.0))
    });
    if a <= 0.0 {
        return;
    }
    let m = b.m(p);
    let st: Vec<bool> = opts
        .iter()
        .map(|o| matches!(*o, SlotChoice::Move { slot, .. } if slot < 4 && dex().mv(m.moves[slot as usize]).stalling))
        .collect();
    let ps: f32 = q.iter().zip(&st).filter(|(_, &s)| s).map(|(x, _)| *x).sum();
    if !st.iter().any(|&s| s) || st.iter().all(|&s| s) {
        return;
    }
    let r = if threatened(b, p) >= 0.75 { 0.26 } else { 0.10 };
    let t = (1.0 - a) * ps + a * r;
    let n = st.iter().filter(|&&s| s).count() as f32;
    for (x, &s) in q.iter_mut().zip(&st) {
        *x = if s {
            if ps > 0.0 { *x * t / ps } else { t / n }
        } else if ps < 1.0 {
            *x * (1.0 - t) / (1.0 - ps)
        } else {
            0.0
        };
    }
}

/// How the option features measure an attack: V1 leaves out what changes a move's type (Pixilate and kin, Weather
/// Ball), several hits, abilities that absorb it, and the Mega Evolution chosen with it; V2 has them. A model says
/// which one it was fitted on (`"dmg": 2`; without it, V1).
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Dmg {
    V1,
    V2,
}

/// `damage_frac` as V2 measures it.
fn full_frac(b: &Battle, p: Pos, mid: MoveId, t: Pos, mega: bool) -> f32 {
    if !b.is_active_alive(t) {
        return 0.0;
    }
    let k = ids();
    let mut c = *b;
    if mega {
        if let Some(forme) = c.m(p).can_mega {
            let i = c.sides[p.side as usize].active[p.slot as usize] as usize;
            c.set_species(p.side as usize, i, forme);
            c.sides[p.side as usize].mons[i].ability = dex().sp(forme).abilities.first().copied().unwrap_or(c.m(p).ability);
        }
    }
    let mv = dex().mv(mid);
    if c.stopped(p, t, mid) {
        return 0.0;
    }
    let hits = match mv.multihit {
        Some(_) if mid == k.m_tripleaxel || mid == k.m_triplekick => 6.0,
        Some((lo, hi)) if lo == hi || c.ability(p) == k.a_skilllink => hi as f32,
        Some(_) => 3.1,
        None => 1.0,
    };
    let mut r = crate::rng::FixedRng { f: 0.5 };
    let mut cx = crate::sim::Ctx::new(&mut r);
    match c.damage_of(&mut cx, p, t, mid) {
        Some(d) => {
            let x = d as f32 * hits;
            let hp = b.m(t).hp.max(1) as f32;
            (x / hp).min(1.0) + if x >= hp { 0.6 } else { 0.0 }
        }
        None => 0.0,
    }
}

/// The most any one foe's attack takes of `p`'s HP (capped at 1): what the foes threaten on it.
pub fn threatened(b: &Battle, p: Pos) -> f32 {
    b.foes_alive(p).map(|q| best_threat(b, q, p, Dmg::V1)).fold(0f32, f32::max)
}

/// Best fraction of `t`'s HP (capped at 1) any of `q`'s attacks takes.
fn best_threat(b: &Battle, q: Pos, t: Pos, how: Dmg) -> f32 {
    let d = dex();
    let m = b.m(q);
    let mut best = 0f32;
    for i in 0..m.nmoves as usize {
        let mid = m.moves[i];
        let mv = d.mv(mid);
        if mv.is_status() {
            continue;
        }
        let mut f = match how {
            Dmg::V1 => damage_frac(b, q, mid, t),
            Dmg::V2 if m.pp[i] == 0 || m.vol.choice_lock.map_or(false, |l| l != mid) || (mid == ids().m_fakeout && m.move_actions > 0) => 0.0,
            Dmg::V2 => full_frac(b, q, mid, t, m.can_mega.is_some() && !b.sides[q.side as usize].mega_used),
        }
        .min(1.0);
        // (V2's calculation has the spread share itself)
        if mv.target.is_spread() && how == Dmg::V1 {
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
pub fn option_features(b: &Battle, p: Pos, opts: &[SlotChoice], how: Dmg) -> Vec<[f32; N]> {
    let mu = (how == Dmg::V2).then(|| super::matchup::estimate(b));
    features_with(b, p, opts, how, mu.as_ref())
}

/// `option_features` with the matchup estimate (V2's) already made: it is the same for every slot.
fn features_with(b: &Battle, p: Pos, opts: &[SlotChoice], how: Dmg, mu: Option<&super::matchup::Matchup>) -> Vec<[f32; N]> {
    let k = ids();
    let d = dex();
    let m = b.m(p);
    let side = p.side as usize;
    let hp = m.hp_fraction();
    let turn1 = b.turn <= 1;
    // what the foes threaten on this Pokémon
    let threatened = b.foes_alive(p).map(|q| best_threat(b, q, p, how)).fold(0f32, f32::max);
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

    let foes_on = |i: usize, mu: &super::matchup::Matchup| -> f32 {
        let foe = &b.sides[1 - side];
        (0..foe.n as usize).filter(|&j| foe.mons[j].active && foe.mons[j].alive()).map(|j| mu.hit[1 - side][j][i]).sum()
    };

    // damage of each (move slot, target location) once
    let mut dmg: Vec<(f32, f32, f32, f32)> = Vec::with_capacity(opts.len()); // damage, kos, ally hit, no effect
    for o in opts {
        let mut r = (0f32, 0f32, 0f32, 0f32);
        if let SlotChoice::Move { slot, target, mega } = *o {
            if slot < 4 {
                let mid = m.moves[slot as usize];
                let mv = d.mv(mid);
                if !mv.is_status() {
                    let hit = |t: Pos, mult: f32, r: &mut (f32, f32, f32, f32)| {
                        let (f, mult) = match how {
                            Dmg::V1 => (damage_frac(b, p, mid, t), mult),
                            Dmg::V2 => (full_frac(b, p, mid, t, mega), 1.0),
                        };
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
                f[const { idx("switch") }] = 1.0;
                f[const { idx("switch_hp") }] = s.hp_fraction();
                f[const { idx("switch_low_user") }] = 1.0 - hp;
                f[const { idx("switch_threatened") }] = threatened;
                f[const { idx("switch_resist") }] = match mu {
                    None => resist_score(b, p, s.types) - resist_score(b, p, m.types),
                    // V2: how much more the foes on the field take from the one coming in than from this one
                    Some(mu) => foes_on(i as usize, mu) - foes_on(b.sides[side].active[p.slot as usize] as usize, mu),
                };
                f[const { idx("switch_turn1") }] = turn1 as u8 as f32;
            }
            SlotChoice::Move { slot, target, mega } => {
                f[const { idx("mega") }] = mega as u8 as f32;
                if slot == 4 {
                    f[const { idx("struggle") }] = 1.0;
                    out.push(f);
                    continue;
                }
                let mid = m.moves[slot as usize];
                let mv = d.mv(mid);
                if m.last_move == Some(mid) && !is_protect(mid) {
                    f[const { idx("repeat_move") }] = 1.0;
                }
                if mv.is_status() {
                    let own_tw = b.sides[side].cond.tailwind > 0;
                    if is_protect(mid) {
                        f[const { idx("protect") }] = 1.0;
                        f[const { idx("protect_repeat") }] = (m.vol.stall_counter > 1) as u8 as f32;
                        f[const { idx("protect_low_hp") }] = 1.0 - hp;
                        f[const { idx("protect_threatened") }] = threatened;
                        f[const { idx("turn1_protect") }] = turn1 as u8 as f32;
                    } else if mid == k.m_tailwind {
                        f[if own_tw { const { idx("tailwind_up") } } else { const { idx("tailwind_set") } }] = 1.0;
                    } else if mid == k.m_trickroom {
                        let good = tr_good && b.field.trick_room == 0;
                        f[if good { const { idx("trickroom_good") } } else { const { idx("trickroom_bad") } }] = 1.0;
                    } else if speed_drop(mid) {
                        f[const { idx("speed_drop") }] = 1.0;
                    } else if mid == k.m_followme || mid == k.m_ragepowder {
                        f[const { idx("redirect") }] = 1.0;
                    } else if mid == k.m_helpinghand {
                        f[const { idx("helping_hand") }] = 1.0;
                    } else if mid == k.m_wideguard || mid == k.m_quickguard {
                        f[const { idx("guard") }] = 1.0;
                    } else if mv.heal.is_some() {
                        f[const { idx("heal") }] = 1.0 - hp;
                    } else if matches!(mv.target, Target::User | Target::Allies | Target::AllySide)
                        && mv.boosts.map_or(false, |x| x.iter().map(|&v| v as i32).sum::<i32>() > 0)
                    {
                        f[const { idx("setup") }] = 1.0;
                    } else {
                        f[const { idx("other_status") }] = 1.0;
                    }
                    if let Some(st) = mv.status {
                        let t = p.from_loc(target).filter(|t| b.is_active_alive(*t));
                        let redundant = match t {
                            Some(t) => b.m(t).status != Status::None || t.side == p.side,
                            None => b.foes_alive(p).all(|t| b.m(t).status != Status::None),
                        };
                        let _ = st;
                        f[const { idx("status_redundant") }] = redundant as u8 as f32;
                    }
                } else {
                    if mid == k.m_fakeout {
                        f[if m.move_actions == 0 { const { idx("fakeout_ok") } } else { const { idx("fakeout_bad") } }] = 1.0;
                    } else if speed_drop(mid) {
                        f[const { idx("speed_drop") }] = 1.0;
                    }
                    let (dm, kos, ally, none) = dmg[oi];
                    f[const { idx("damage") }] = dm;
                    f[const { idx("ko") }] = kos;
                    f[const { idx("best") }] = (best > 0.0 && dm >= best - 1e-6) as u8 as f32;
                    f[const { idx("dmg_rel") }] = if best > 0.0 { dm / best } else { 0.0 };
                    f[const { idx("hits_ally") }] = ally;
                    f[const { idx("spread") }] = mv.target.is_spread() as u8 as f32;
                    f[const { idx("no_effect") }] = none;
                    f[const { idx("priority") }] = (mv.priority > 0) as u8 as f32;
                    f[const { idx("attack_threatened") }] = threatened;
                    if let Some(t) = p.from_loc(target).filter(|t| t.side != p.side && b.is_active_alive(*t)) {
                        let th = b.m(t).hp_fraction();
                        f[const { idx("target_hp") }] = th;
                        f[const { idx("target_faster") }] = (b.action_speed(t) > my_speed) as u8 as f32;
                        // the weaker of the two foes
                        let other = b.foes_alive(p).filter(|&q| q != t).map(|q| b.m(q).hp_fraction()).next();
                        f[const { idx("target_low") }] = other.map_or(0.0, |oh| (th < oh) as u8 as f32);
                    }
                }
            }
        }
        if let Some(mu) = mu {
            let ko = f[const { idx("ko") }] > 0.0;
            f[N_V1..].copy_from_slice(&more(b, p, o, mu, ko));
        }
        out.push(f);
    }
    out
}

/// Who and what an option is about, for the embeddings beside the features (`OptionEmb::more`): the species aimed at
/// (or coming in), the ally's, the foes', and the user's item; each plus one, 0 for none.
pub fn option_ids(b: &Battle, p: Pos, o: &SlotChoice) -> [usize; 5] {
    let sp = |q: Pos| if b.is_active_alive(q) { b.m(q).base_species as usize + 1 } else { 0 };
    let t = 1 - p.side as usize;
    let aimed = match *o {
        SlotChoice::Move { slot, target, .. } if slot < 4 && !dex().mv(b.m(p).moves[slot as usize]).target.is_spread() => {
            p.from_loc(target).filter(|q| *q != p).map_or(0, sp)
        }
        SlotChoice::Switch(i) => b.sides[p.side as usize].mons[i as usize].base_species as usize + 1,
        _ => 0,
    };
    let item = b.m(p).item;
    [
        aimed,
        b.ally_alive(p).map_or(0, sp),
        sp(Pos::new(t, 0)),
        sp(Pos::new(t, 1)),
        if item == NO_ITEM { 0 } else { item as usize + 1 },
    ]
}

/// V2's features past the first `N_V1`, for one option.
fn more(b: &Battle, p: Pos, o: &SlotChoice, mu: &super::matchup::Matchup, ko: bool) -> [f32; N - N_V1] {
    let (s, t) = (p.side as usize, 1 - p.side as usize);
    let me = b.sides[s].active[p.slot as usize] as usize;
    let foes = || (0..2).map(move |k| Pos::new(t, k)).filter(|&q| b.is_active_alive(q));
    let at = |q: Pos| b.sides[q.side as usize].active[q.slot as usize] as usize;
    let mut f = [0f32; N - N_V1];
    if me >= 4 {
        return f;
    }
    // what the foes on the field do to our Pokémon i: all of it, and what lands before it moves
    let taken = |i: usize| -> (f32, f32) {
        let (mut sum, mut first) = (0f32, 0f32);
        for q in foes() {
            let j = at(q);
            if j < 4 {
                sum += mu.hit[t][j][i];
                first += if mu.speed[t][j] > mu.speed[s][i] { mu.hit[t][j][i] } else { mu.prio[t][j][i] };
            }
        }
        (sum, first)
    };
    let deals = |i: usize| foes().filter(|&q| at(q) < 4).map(|q| mu.hit[s][i][at(q)]).fold(0f32, f32::max);
    let (sum, first) = taken(me);
    f[0] = first;
    f[1] = sum;
    f[2] = b.m(p).hp_fraction();
    f[3] = deals(me);
    f[4] = b.field.trick_room as f32 / 5.0;
    f[5] = b.sides[s].cond.tailwind as f32 / 4.0;
    f[6] = b.sides[t].cond.tailwind as f32 / 4.0;
    let alive = |s: usize| b.sides[s].mons[..b.sides[s].n as usize].iter().filter(|m| m.alive()).count() as f32;
    f[7] = (alive(s) - alive(t)) / 4.0;
    let ally = b.ally_alive(p).map(at).filter(|&i| i < 4);
    f[8] = ally.map_or(0.0, |i| taken(i).0.min(1.0));
    f[15] = (b.turn as f32 / 10.0).min(1.5);
    f[16] = (b.m(p).move_actions == 0) as u8 as f32;
    f[17] = (alive(s) - 1.0 - ally.is_some() as u8 as f32) / 2.0;
    f[18] = foes().any(|q| at(q) < 4 && ((mu.hit[s][me][at(q)] >= 1.0 && mu.speed[s][me] > mu.speed[t][at(q)]) || mu.prio[s][me][at(q)] >= 1.0)) as u8 as f32;
    f[19] = foes().any(|q| b.m(q).move_actions == 0 && b.m(q).moves[..b.m(q).nmoves as usize].contains(&ids().m_fakeout)) as u8 as f32;
    f[20] = ally.map_or(0.0, deals);
    f[21] = foes().count() as f32 / 2.0;
    match *o {
        SlotChoice::Move { slot, target, .. } if slot < 4 => {
            let mid = b.m(p).moves[slot as usize];
            let mv = dex().mv(mid);
            f[27] = mv.accuracy.map_or(1.0, |a| a as f32 / 100.0);
            let aimed: Vec<Pos> = if mv.target.is_spread() {
                foes().collect()
            } else {
                p.from_loc(target).filter(|q| q.side != p.side && b.is_active_alive(*q)).into_iter().collect()
            };
            let n = aimed.len().max(1) as f32;
            for &q in &aimed {
                let j = at(q);
                if j >= 4 {
                    continue;
                }
                f[9] = f[9].max(mu.hit[t][j][me]).max(ally.map_or(0.0, |i| mu.hit[t][j][i]));
                f[10] += (b.m(q).vol.stall_counter > 1) as u8 as f32 / n;
                if ko && (mu.speed[s][me] > mu.speed[t][j] || mv.priority > 0) {
                    f[11] = 1.0;
                }
                let m = b.m(q);
                f[22] += (mu.speed[t][j] > mu.speed[s][me]) as u8 as f32 / n;
                f[23] += (m.stats[ATK] > m.stats[SPA]) as u8 as f32 / n;
                f[24] += m.last_move.map_or(false, |x| dex().mv(x).is_status()) as u8 as f32 / n;
                f[25] = f[25].max(mu.hit[s][me][j]);
                f[26] += (m.status != Status::None) as u8 as f32 / n;
                if ally.map_or(false, |i| mu.hit[s][i][j] >= 1.0) {
                    f[13] += 1.0 / n;
                }
            }
        }
        SlotChoice::Switch(i) if (i as usize) < 4 => {
            f[12] = taken(i as usize).0;
            f[14] = deals(i as usize);
        }
        _ => {}
    }
    f
}

#[cfg(test)]
mod emb_tests {
    use super::*;

    /// The scores with the second layer (`Pool`) and a known player (`Who`), against the sums written out plainly.
    #[test]
    fn pool_and_who_as_written() {
        let (dim, h, p, d) = (3usize, 10usize, 36usize, N + 1);
        let mut seed = 7u64;
        let mut rnd = || {
            seed = seed.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
            ((seed >> 40) as f32 / (1u64 << 24) as f32 - 0.5) * 0.4
        };
        let mut row = |n: usize| -> Vec<f32> { (0..n).map(|_| rnd()).collect() };
        let mut mat = |r: usize, c: usize| -> Vec<Vec<f32>> { (0..r).map(|_| row(c)).collect() };
        let (sp, mv, mv2) = (mat(5, dim), mat(12, dim), mat(12, dim));
        let (t0, t1, t2, t3) = (mat(6, dim), mat(6, dim), mat(6, dim), mat(6, dim));
        let (w, a, b) = (mat(d + 6 * dim, h), mat(h, p), mat(h + 2 * p, p));
        let v1 = mat(1, d);
        let (u, mean, bh, vh) = (v1[0].clone(), mat(1, d)[0].clone(), mat(1, h)[0].clone(), mat(1, h)[0].clone());
        let (ab, bb, w2) = (mat(1, p)[0].clone(), mat(1, p)[0].clone(), mat(1, p)[0].clone());
        let (qh, qu) = (mat(1, h)[0].clone(), mat(1, d)[0].clone());
        let std = vec![0.5f32; d];
        let zero = (vec![0f32; h], vec![0f32; d]);
        let j = serde_json::json!({"mean": mean, "std": std, "u": u, "W": w, "b": bh, "v": vh, "dim": dim, "species": sp, "moves": mv, "moves2": mv2,
            "aimed": t0, "ally": t1, "foes": t2, "items": t3, "A": a, "a": ab, "B": b, "bb": bb, "w2": w2,
            "who": [{"name": "people", "h": zero.0, "u": zero.1}, {"name": "x", "h": qh, "u": qu}]});
        let m = OptionEmb::from_json(&j).unwrap();
        let mut xs = vec![[0f32; N]; 3];
        for (o, x) in xs.iter_mut().enumerate() {
            for i in (o..N).step_by(3) {
                x[i] = 0.1 * (i % 7) as f32;
            }
            x[5] = 0.3;
        }
        let rates = [-1.0f32, -2.0, -0.5];
        let mvs = [1i32, 3, -1];
        let exs = [[1usize, 2, 3, 0, 4], [0, 2, 3, 0, 4], [5, 2, 3, 0, 4]];
        for known in [false, true] {
            set_who(1, known.then_some("x"));
            let got = m.scores(&xs, &rates, 2, &mvs, &exs, 1);
            let mut want = vec![];
            let mut hs = vec![];
            for o in 0..3 {
                let z: Vec<f32> = (0..d).map(|i| ((if i < N { xs[o][i] } else { rates[o] }) - mean[i]) / 0.5).collect();
                let mi = (mvs[o] + 8) as usize;
                let mut inp = z.clone();
                inp.extend(&mv[mi]);
                inp.extend(&sp[2]);
                inp.extend(&t0[exs[o][0]]);
                inp.extend(&t1[2]);
                inp.extend((0..dim).map(|k| t2[3][k] + t2[0][k]));
                inp.extend(&t3[4]);
                let hh: Vec<f32> = (0..h).map(|k| (bh[k] + if known { qh[k] } else { 0.0 } + inp.iter().enumerate().map(|(i, x)| x * w[i][k]).sum::<f32>()).tanh()).collect();
                want.push(
                    (0..d).map(|i| z[i] * (u[i] + if known { qu[i] } else { 0.0 })).sum::<f32>()
                        + (0..h).map(|k| hh[k] * vh[k]).sum::<f32>()
                        + (0..dim).map(|k| sp[2][k] * mv2[mi][k]).sum::<f32>(),
                );
                hs.push(hh);
            }
            let q: Vec<Vec<f32>> = hs.iter().map(|x| (0..p).map(|k| (ab[k] + (0..h).map(|i| x[i] * a[i][k]).sum::<f32>()).max(0.0)).collect()).collect();
            for o in 0..3 {
                let mut inp = hs[o].clone();
                inp.extend((0..p).map(|k| q.iter().map(|x| x[k]).fold(0.0, f32::max)));
                inp.extend((0..p).map(|k| q.iter().map(|x| x[k]).sum::<f32>() / 3.0));
                want[o] += (0..p).map(|k| w2[k] * (bb[k] + inp.iter().enumerate().map(|(i, x)| x * b[i][k]).sum::<f32>()).max(0.0)).sum::<f32>();
                assert!((got[o] - want[o]).abs() < 2e-3, "option {o}, known {known}: {} for {}", got[o], want[o]);
            }
        }
        set_who(1, None);
    }
}
