//! The network, run by hand. One vector per Pokémon (its static part cached per set), a trunk per point of view that
//! gives the win chance, and a scorer over each slot's options that gives the policy over joint actions.
use crate::enc::*;
use crate::big::*;
use crate::facts::Card;
use std::collections::HashMap;

use vgc::sim::choice::{Choice, SlotChoice};
use vgc::state::*;

pub struct Mat { pub i: usize, pub o: usize, pub w: Vec<f32> }

/// out += Σ x[j] · W[j], skipping zeros (rows are inputs). Widths are multiples of 16.
#[inline]
pub fn addmul(m: &Mat, x: &[f32], out: &mut [f32]) {
    debug_assert!(x.len() == m.i && out.len() == m.o);
    #[cfg(target_arch = "x86_64")]
    {
        if std::is_x86_feature_detected!("avx512f") { return unsafe { addmul512(&m.w, x, out) }; }
        if std::is_x86_feature_detected!("avx2") && std::is_x86_feature_detected!("fma") { return unsafe { addmul256(&m.w, x, out) }; }
    }
    addmul_plain(&m.w, x, out)
}
#[inline(always)]
fn addmul_body(w: &[f32], x: &[f32], out: &mut [f32], fma: bool) {
    let o = out.len();
    let mut idx = [0u16; 2048];
    let mut n = 0;
    for (j, v) in x.iter().enumerate() { idx[n] = j as u16; n += (*v != 0.0) as usize; }
    let mut at = 0;
    while at < o {
        let k = (o - at).min(64);
        let mut acc = [0f32; 64];
        acc[..k].copy_from_slice(&out[at..at + k]);
        for &j in &idx[..n] {
            let v = x[j as usize];
            let r = &w[j as usize * o + at..j as usize * o + at + k];
            if k == 64 { let r: &[f32; 64] = r.try_into().unwrap(); for q in 0..64 { acc[q] = if fma { r[q].mul_add(v, acc[q]) } else { acc[q] + r[q] * v }; } }
            else if k == 32 { let r: &[f32; 32] = r.try_into().unwrap(); for q in 0..32 { acc[q] = if fma { r[q].mul_add(v, acc[q]) } else { acc[q] + r[q] * v }; } }
            else { for q in 0..k { acc[q] = if fma { r[q].mul_add(v, acc[q]) } else { acc[q] + r[q] * v }; } }
        }
        out[at..at + k].copy_from_slice(&acc[..k]);
        at += k;
    }
}
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx512f")]
unsafe fn addmul512(w: &[f32], x: &[f32], out: &mut [f32]) {
    use std::arch::x86_64::*;
    let o = out.len();
    let mut idx = [0u16; 2048];
    let mut n = 0;
    for (j, v) in x.iter().enumerate() { idx[n] = j as u16; n += (*v != 0.0) as usize; }
    let mut at = 0;
    let (wp, op) = (w.as_ptr(), out.as_mut_ptr());
    while o - at >= 64 {
        let mut a = [_mm512_loadu_ps(op.add(at)), _mm512_loadu_ps(op.add(at + 16)), _mm512_loadu_ps(op.add(at + 32)), _mm512_loadu_ps(op.add(at + 48))];
        for &j in &idx[..n] { let v = _mm512_set1_ps(*x.get_unchecked(j as usize)); let r = wp.add(j as usize * o + at); for q in 0..4 { a[q] = _mm512_fmadd_ps(_mm512_loadu_ps(r.add(q * 16)), v, a[q]); } }
        for q in 0..4 { _mm512_storeu_ps(op.add(at + q * 16), a[q]); }
        at += 64;
    }
    while o - at >= 16 {
        let mut a = _mm512_loadu_ps(op.add(at));
        for &j in &idx[..n] { a = _mm512_fmadd_ps(_mm512_loadu_ps(wp.add(j as usize * o + at)), _mm512_set1_ps(*x.get_unchecked(j as usize)), a); }
        _mm512_storeu_ps(op.add(at), a);
        at += 16;
    }
    while at < o { let mut a = *op.add(at); for &j in &idx[..n] { a += w[j as usize * o + at] * x[j as usize]; } *op.add(at) = a; at += 1; }
}
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx2,fma")]
unsafe fn addmul256(w: &[f32], x: &[f32], out: &mut [f32]) { addmul_body(w, x, out, true) }
fn addmul_plain(w: &[f32], x: &[f32], out: &mut [f32]) { addmul_body(w, x, out, false) }
#[inline]
fn relu(x: &mut [f32]) { for v in x { if *v < 0.0 { *v = 0.0 } } }

const MAXT: usize = 1024;

pub struct Net {
    pub big: Option<Big>,
    species: Mat, item: Mat, ability: Mat,
    stat1: Mat, stat1b: Vec<f32>, stat2: Mat, stat2b: Vec<f32>, dynw: Mat,
    t1: Mat, t1b: Vec<f32>, t2: Mat, t2b: Vec<f32>, val: Mat, valb: Vec<f32>,
    pu: Mat, pc: Mat, pt_own: Mat, pt_foe: Mat, pb: Vec<f32>, po: Mat, pl: Mat, pe: Mat, pd: Vec<f32>,
    /// Per move: its vector, and what it adds to the option scorer.
    mvec: Vec<f32>, mproj: Vec<f32>, mw: usize,
    pub t: usize, pub u: usize, pub p: usize, pub e: usize,
}
/// What a set gives its Pokémon's vector.
pub type V = Box<[f32]>;
pub type Store = Cards<V>;

/// The network's view of a position: vectors of the Pokémon and the trunk's output per point of view.
/// `x`: the vectors, one after another: side 0's four, side 1's four (the large network: each side's four, then its field).
pub struct Seen { pub snap: Snap, pub x: Vec<f32>, pub d: usize, pub step: usize }
impl Seen { #[inline] pub fn at(&self, s: usize, i: usize) -> &[f32] { let k = (s * self.step + i) * self.d; &self.x[k..k + self.d] } }

fn read(path: &str) -> std::io::Result<HashMap<String, (Vec<usize>, Vec<f32>)>> {
    let d = std::fs::read(path)?;
    let mut p = 0;
    let mut u = |n: usize| { let r = &d[p..p + n]; p += n; r.to_vec() };
    let num = |b: Vec<u8>| u32::from_le_bytes(b.try_into().unwrap()) as usize;
    assert!(u(4) == b"SALN", "not a Salamence network");
    let n = num(u(4));
    let mut out = HashMap::new();
    for _ in 0..n {
        let l = num(u(4)); let name = String::from_utf8(u(l)).unwrap();
        let k = num(u(4)); let shape: Vec<usize> = (0..k).map(|_| num(u(4))).collect();
        let c: usize = shape.iter().product();
        let v = u(c * 4).chunks(4).map(|b| f32::from_le_bytes(b.try_into().unwrap())).collect();
        out.insert(name, (shape, v));
    }
    Ok(out)
}

impl Net {
    pub fn load(path: &str) -> std::io::Result<Net> {
        let mut m = read(path)?;
        let big = m.contains_key("qkv.0.weight");
        // PyTorch keeps linear weights as out × in; ours are in × out
        let none = || Mat { i: 0, o: 0, w: vec![] };
        let mut lin = |n: &str| { let (s, v) = m.remove(&format!("{n}.weight")).unwrap_or_else(|| panic!("{n}.weight")); let (o, i) = (s[0], s[1]); let mut w = vec![0.0; o * i]; for a in 0..o { for b in 0..i { w[b * o + a] = v[a * i + b] } } Mat { i, o, w } };
        let (stat1, stat2, dynw) = (lin("stat1"), lin("stat2"), lin("dyn"));
        let (t1, t2, val) = if big { (none(), none(), none()) } else { (lin("t1"), lin("t2"), lin("val")) };
        let (pu, pc, pt_own, pt_foe, po, pl, pe, ml, mp) = (lin("pu"), lin("pc"), lin("pt_own"), lin("pt_foe"), lin("po"), lin("pl"), lin("pe"), lin("move_lin"), lin("pm"));
        let layers = if big { (0..).map_while(|l| Some((l, m.get(&format!("qkv.{l}.weight"))?.0[1]))).collect::<Vec<_>>() } else { vec![] };
        let big = if big {
            let mut lin = |n: &str| { let (s, v) = m.remove(&format!("{n}.weight")).unwrap_or_else(|| panic!("{n}.weight")); let (o, i) = (s[0], s[1]); let mut w = vec![0.0; o * i]; for a in 0..o { for b in 0..i { w[b * o + a] = v[a * i + b] } } Mat { i, o, w } };
            let ls: Vec<[Mat; 4]> = layers.iter().map(|(l, _)| ["qkv", "out", "f1", "f2"].map(|n| lin(&format!("{n}.{l}")))).collect();
            let (edge, fld, v1, val) = (lin("edge"), lin("fld"), lin("v1"), lin("val"));
            let mut vec = |n: String| m.remove(&n).unwrap_or_else(|| panic!("{n}")).1;
            let mut norm = |n: String| Norm { w: vec(format!("{n}.weight")), b: vec(format!("{n}.bias")) };
            let ns: Vec<[Norm; 2]> = layers.iter().map(|(l, _)| ["n1", "n2"].map(|n| norm(format!("{n}.{l}")))).collect();
            let nf = norm("nf".into());
            let layers: Vec<Layer> = ls.into_iter().zip(ns).enumerate().map(|(l, (w, [n1, n2]))| { let mut k = ["qkv", "out", "f1", "f2"].iter(); let [qkv, out, f1, f2] = w.map(|x| Pack::new(&x, vec(format!("{}.{l}.bias", k.next().unwrap())))); Layer { n1, n2, qkv, out, f1, f2 } }).collect();
            let layers_n = layers.len(); let hd = edge.o / layers_n;
            Some(Big { d: fld.o, hd, layers, nf, rel: { let v = vec("rel".into()); let nl = layers_n; (0..7).map(|k| { let mut r = [0f32; 48]; for l in 0..nl { for h in 0..hd { r[l * hd + h] = v[(l * 7 + k) * hd + h] } } r }).collect() }, edge: (0..7).map(|k| { let mut r = [0f32; 48]; r[..edge.o].copy_from_slice(&edge.w[k * edge.o..(k + 1) * edge.o]); r }).collect(), fld, fldb: vec("fld.bias".into()), v1: Pack::new(&v1, vec("v1.bias".into())), val: val.w })
        } else { None };
        let mut vec = |n: &str| m.remove(n).unwrap_or_else(|| panic!("{n}"));
        let mut emb = |n: &str| { let (s, v) = vec(&format!("{n}.weight")); Mat { i: s[0], o: s[1], w: v } };
        let (species, item, ability, me) = (emb("species"), emb("item"), emb("ability"), emb("move"));
        let mut b = |n: &str| vec(n).1;
        let mlb = b("move_lin.bias");
        let nm = me.i; let mw = me.o;
        let mut mvec = vec![0.0; nm * mw]; let mut mproj = vec![0.0; nm * mp.o];
        for (i, f) in move_feats().iter().enumerate() {
            let mut v: Vec<f32> = (0..mw).map(|j| me.w[i * mw + j] + mlb[j]).collect();
            addmul(&ml, f, &mut v); relu(&mut v);
            mvec[i * mw..(i + 1) * mw].copy_from_slice(&v);
            addmul(&mp, &v, &mut mproj[i * mp.o..(i + 1) * mp.o]);
        }
        let (t1b, t2b, valb) = if big.is_some() { Default::default() } else { (b("t1.bias"), b("t2.bias"), b("val.bias")) };
        let net = Net { t: t1.o, u: t2.o, p: po.o, e: pe.o, stat1b: b("stat1.bias"), stat2b: b("stat2.bias"), t1b, t2b, valb, pb: b("po.bias"), pd: b("pair"), species, item, ability, stat1, stat2, dynw, t1, t2, val, pu, pc, pt_own, pt_foe, po, pl, pe, mvec, mproj, mw, big };
        assert!(net.t <= MAXT && net.u <= MAXT && (net.big.is_some() || net.t1.i == 6 * net.dynw.o + NF) && net.dynw.i == ND && net.po.i == NO && net.e <= 16, "network of another shape");
        Ok(net)
    }

    /// What a set contributes to its Pokémon's vector.
    pub fn card(&self, m: &Mon) -> V {
        let mut x = vec![];
        let row = |t: &Mat, i: usize| t.w[i * t.o..(i + 1) * t.o].to_vec();
        x.extend(row(&self.species, m.species as usize)); x.extend(row(&self.item, m.item as usize)); x.extend(item_feats()[m.item as usize]); x.extend(row(&self.ability, m.ability as usize));
        let mut mv = vec![0.0; self.mw];
        for q in 0..m.nmoves as usize { let i = m.moves[q] as usize; for j in 0..self.mw { mv[j] += self.mvec[i * self.mw + j] } }
        x.extend(mv);
        let mut s = [0.0; NS]; static_feats(m, &mut s); x.extend(s);
        let mut h = self.stat1b.clone(); addmul(&self.stat1, &x, &mut h); relu(&mut h);
        let mut o = self.stat2b.clone(); addmul(&self.stat2, &h, &mut o); o.into()
    }

    pub fn see(&self, b: &Battle, st: &mut Store) -> Seen { self.see_many(&[b], st).pop().unwrap() }
    pub fn see_many(&self, bs: &[&Battle], st: &mut Store) -> Vec<Seen> {
        let mut v: Vec<Seen> = bs.iter().map(|b| self.start(b, st)).collect();
        if let Some(g) = &self.big { let (mut x, z): (Vec<&mut [f32]>, Vec<&Snap>) = v.iter_mut().map(|z| (&mut z.x[..], &z.snap)).unzip(); g.run(&mut x, &z) }
        v
    }
    /// Win chances of side 0.
    pub fn values(&self, bs: &[&Battle], st: &mut Store) -> Vec<f32> {
        let on: Vec<&Battle> = bs.iter().filter(|b| !b.ended).copied().collect();
        let z = self.see_many(&on, st);
        let l: Vec<f32> = match &self.big { Some(g) if !z.is_empty() => g.logits(&z.iter().map(|z| &z.x[..]).collect::<Vec<_>>()), _ => on.iter().zip(&z).map(|(b, z)| self.logit(b, z, 0)).collect() };
        let mut l = l.into_iter();
        bs.iter().map(|b| if b.ended { match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 } } else { 1.0 / (1.0 + (-l.next().unwrap()).exp()) }).collect()
    }
    fn start(&self, b: &Battle, st: &mut Store) -> Seen {
        let snap = snap(b, st, |m| self.card(m));
        let d = self.dynw.o; let step = if self.big.is_some() { 5 } else { 4 };
        let mut x = vec![0.0; 2 * step * d];
        for s in 0..2 { for i in 0..4 { if snap.at[s][i] != EMPTY { let v = &mut x[(s * step + i) * d..(s * step + i + 1) * d]; v.copy_from_slice(&st.list[snap.card[s][i] as usize].1); addmul(&self.dynw, &snap.dynf[s][i], v); if self.big.is_none() { relu(v) } } } }
        if let Some(g) = &self.big { for s in 0..2 { let mut f = [0f32; NF]; field_feats(b, s, &mut f); let v = &mut x[(s * 5 + 4) * d..(s * 5 + 5) * d]; v.copy_from_slice(&g.fldb); addmul(&g.fld, &f, v); } }
        Seen { snap, x, d, step }
    }
    fn trunk(&self, b: &Battle, z: &Seen, me: usize, u: &mut [f32; MAXT]) {
        let h = z.d;
        let mut x = vec![0f32; 6 * h + NF];
        for (k, s) in [me, 1 - me].into_iter().enumerate() {
            let o = k * 3 * h;
            x[o..o + h].copy_from_slice(z.at(s, 0)); x[o + h..o + 2 * h].copy_from_slice(z.at(s, 1));
            for ((x, a), b) in x[o + 2 * h..o + 3 * h].iter_mut().zip(z.at(s, 2)).zip(z.at(s, 3)) { *x = a + b }
        }
        let mut f = [0f32; NF]; field_feats(b, me, &mut f); x[6 * h..].copy_from_slice(&f);
        let mut h = [0f32; MAXT];
        h[..self.t].copy_from_slice(&self.t1b); addmul(&self.t1, &x, &mut h[..self.t]); relu(&mut h[..self.t]);
        u[..self.u].copy_from_slice(&self.t2b); addmul(&self.t2, &h[..self.t], &mut u[..self.u]); relu(&mut u[..self.u]);
    }
    /// Win chance of side 0.
    pub fn value(&self, b: &Battle, st: &mut Store) -> f32 {
        if b.ended { return match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }; }
        let z = self.see(b, st);
        self.value_of(b, &z)
    }
    pub fn value_of(&self, b: &Battle, z: &Seen) -> f32 {
        1.0 / (1.0 + (-self.logit(b, z, 0)).exp())
    }
    pub fn logit(&self, b: &Battle, z: &Seen, me: usize) -> f32 {
        if let Some(g) = &self.big { let v = g.logit(&z.x); return if me == 0 { v } else { -v }; }
        let mut u = [0f32; MAXT]; self.trunk(b, z, me, &mut u);
        let mut v = self.valb[0]; for j in 0..self.u { v += u[j] * self.val.w[j * self.val.o] } v
    }
    /// Scores of the options of each of `side`'s slots, and their pair vectors.
    pub fn option_scores(&self, b: &Battle, z: &Seen, st: &Store, side: usize, opts: &[Vec<SlotChoice>; 2]) -> [Vec<(f32, [f32; 16])>; 2] {
        let mut ctx = self.pb.clone();
        if self.big.is_some() { addmul(&self.pc, z.at(side, 4), &mut ctx) } else { let mut u = [0f32; MAXT]; self.trunk(b, z, side, &mut u); addmul(&self.pc, &u[..self.u], &mut ctx) }
        let mut to: [Option<Vec<f32>>; 8] = Default::default();
        [0, 1].map(|slot| {
            let mut base = ctx.clone(); addmul(&self.pu, z.at(side, slot), &mut base);
            opts[slot].iter().map(|o| {
                let mut f = [0f32; NO];
                let (mv, tp) = option_feats(b, &z.snap, st, side, slot, o, &mut f);
                let mut h = base.clone();
                addmul(&self.po, &f, &mut h);
                if f[0] > 0.0 { let q = &self.mproj[mv as usize * self.p..(mv as usize + 1) * self.p]; for j in 0..self.p { h[j] += q[j] } }
                if tp < 8 { let t = to[tp as usize].get_or_insert_with(|| { let mut v = vec![0f32; self.p]; if tp < 4 { addmul(&self.pt_own, z.at(side, tp as usize), &mut v) } else { addmul(&self.pt_foe, z.at(1 - side, tp as usize - 4), &mut v) } v }); for j in 0..self.p { h[j] += t[j] } }
                relu(&mut h);
                let mut l = [0f32; 1]; addmul(&self.pl, &h, &mut l);
                let mut e = [0f32; 16]; addmul(&self.pe, &h, &mut e[..self.e]);
                (l[0], e)
            }).collect()
        })
    }
    /// The policy over joint choices.
    pub fn policy(&self, b: &Battle, z: &Seen, st: &Store, side: usize, choices: &[Choice]) -> Vec<f32> {
        if choices.len() == 1 { return vec![1.0]; }
        let mut opts: [Vec<SlotChoice>; 2] = [vec![], vec![]];
        let mut ix = Vec::with_capacity(choices.len());
        for c in choices { let mut q = [0u8; 2]; for k in 0..2 { q[k] = opts[k].iter().position(|x| *x == c.slots[k]).unwrap_or_else(|| { opts[k].push(c.slots[k]); opts[k].len() - 1 }) as u8 } ix.push(q); }
        let s = self.option_scores(b, z, st, side, &opts);
        let mut l: Vec<f32> = ix.iter().map(|q| { let (x, y) = (&s[0][q[0] as usize], &s[1][q[1] as usize]); let mut v = x.0 + y.0; for j in 0..self.e { v += x.1[j] * y.1[j] * self.pd[j] } v }).collect();
        softmax(&mut l); l
    }
}
pub fn softmax(l: &mut [f32]) { let m = l.iter().cloned().fold(f32::MIN, f32::max); let mut t = 0.0; for x in l.iter_mut() { *x = (*x - m).exp(); t += *x } for x in l.iter_mut() { *x /= t } }
#[allow(unused)]
fn unused(_: &Card) {}
