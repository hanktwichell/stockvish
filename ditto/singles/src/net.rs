//! The network: a win chance for side 0 and, for each side, how likely each choice is to be the one a search takes. Written by
//! `train/train.py` (`Net.dump`), whose shapes these are. The first layer is a sum of vectors, one for each Pokemon in its place and one
//! for each fact of the field; the Pokemon's are kept, since most stay as they are from one position to the next.
use crate::{big, feat::*};
use pikapro::*;

/// Widths: a Pokemon's vector, the first layer, the second, the policy's; `pair`: the first layer's halves are multiplied unit by unit.
#[derive(Clone, Copy)] struct Shape { m: usize, h1: usize, h2: usize, q: usize, pair: bool }
pub struct Small { d: Shape, mon: Vec<f32>, act: Vec<f32>, fld: Vec<f32>, num: Vec<f32>, num_b: Vec<f32>, place: Vec<Vec<f32>>, b1: Vec<f32>, l2: Vec<f32>, l2_b: Vec<f32>, out: Vec<f32>, out_b: Vec<f32>, q: Vec<f32>, q_b: Vec<f32>, mv: Vec<f32>, mb: Vec<f32>, sw: Vec<f32>, sw_b: Vec<f32>, wm: Vec<f32>, wa: Vec<f32>, wf: Vec<f32>, wn: Vec<f32>, id: u64 }
/// Either network.
pub enum Net { Small(Box<Small>), Big { net: big::Big, mv: Vec<f32>, mb: Vec<f32> } }
/// What one look at a position gives: the value, and what the policy needs.
pub struct Look { pub value: f32, wide: usize, sw: Vec<f32>, q: Vec<f32> }

#[inline(always)] fn add(o: &mut [f32], x: &[f32]) { for (a, b) in o.iter_mut().zip(x) { *a += *b } }
#[inline(always)] fn relu(o: &mut [f32]) { for a in o { *a = a.max(0.0) } }
/// `w` holds the matrix by input column (turned round when read), so nothing is spent on inputs that are zero.
#[cfg(all(target_arch = "x86_64", target_feature = "avx2", target_feature = "fma"))]
#[inline(always)] fn mul(o: &mut [f32], w: &[f32], x: &[f32]) {
    use std::arch::x86_64::*; let n = o.len(); assert!(w.len() >= n * x.len() && x.len() <= 2048);
    let mut nz = [0u16; 2048]; let mut m = 0; for (i, v) in x.iter().enumerate() { nz[m] = i as u16; m += (*v != 0.0) as usize }
    // every index below is under n * x.len(), checked above
    unsafe {
        let (op, wp) = (o.as_mut_ptr(), w.as_ptr()); let mut b = 0;
        while b + 8 <= n {
            let k = ((n - b) / 8).min(8); let mut r = [_mm256_setzero_ps(); 8]; for j in 0..k { r[j] = _mm256_loadu_ps(op.add(b + j * 8)) }
            if k == 8 { for &i in &nz[..m] { let v = _mm256_set1_ps(*x.get_unchecked(i as usize)); let p = wp.add(i as usize * n + b); for j in 0..8 { r[j] = _mm256_fmadd_ps(v, _mm256_loadu_ps(p.add(j * 8)), r[j]) } } }
            else { for &i in &nz[..m] { let v = _mm256_set1_ps(*x.get_unchecked(i as usize)); let p = wp.add(i as usize * n + b); for j in 0..k { r[j] = _mm256_fmadd_ps(v, _mm256_loadu_ps(p.add(j * 8)), r[j]) } } }
            for j in 0..k { _mm256_storeu_ps(op.add(b + j * 8), r[j]) } b += k * 8;
        }
        for b in b..n { for &i in &nz[..m] { *op.add(b) += *x.get_unchecked(i as usize) * *wp.add(i as usize * n + b) } }
    }
}
#[cfg(not(all(target_arch = "x86_64", target_feature = "avx2", target_feature = "fma")))]
fn mul(o: &mut [f32], w: &[f32], x: &[f32]) { let n = o.len(); for (i, v) in x.iter().enumerate() { if *v != 0.0 { for (a, b) in o.iter_mut().zip(&w[i * n..(i + 1) * n]) { *a += v * b } } } }
struct Kept { key: u64, lin: f32, sw: Vec<f32>, c: Vec<f32> }
const KEPT: usize = 4096;
struct Room { keep: Vec<Kept>, e: Vec<f32>, a: Vec<f32>, b: Vec<f32> }
thread_local! { static KEEP: std::cell::RefCell<Room> = std::cell::RefCell::new(Room { keep: (0..KEPT).map(|_| Kept { key: 0, lin: 0.0, sw: vec![], c: vec![] }).collect(), e: vec![], a: vec![], b: vec![] }) }
#[inline(always)] fn hash(seed: u64, m: &[u16; MON], n: &[f32; NUM]) -> u64 {
    let mut h = seed; let mut e = |x: u64| { h = (h ^ x).wrapping_mul(0x9E3779B97F4A7C15); h ^= h >> 29 };
    for c in m.chunks(4) { e(c.iter().fold(0, |a, b| a << 16 | *b as u64)) } for c in n.chunks_exact(2) { e((c[0].to_bits() as u64) << 32 | c[1].to_bits() as u64) } h | 1
}
impl Net {
    pub fn read(path: &str) -> std::io::Result<Net> {
        let b = std::fs::read(path)?; let v: Vec<f32> = b.chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect();
        if v.first() != Some(&7777.0) { return Ok(Net::Small(Box::new(Small::read(path)?))) }
        let mut r = big::Reader { v: &v, at: 0 }; let net = big::Big::read(&mut r); let mv = r.take(2000 * net.width()); let mb = r.take(2000); assert_eq!(r.at, v.len(), "{path}: another shape"); Ok(Net::Big { net, mv, mb })
    }
    pub fn look(&self, f: &Feat) -> Look {
        match self { Net::Small(n) => n.look(f), Net::Big { net, .. } => { let d = net.width(); let mut l = Look { value: 0.0, wide: d, sw: vec![0.0; 12 * (d + 1)], q: vec![0.0; 2 * d] }; let v = net.look(f, &mut l.q, &mut l.sw); l.value = 1.0 / (1.0 + (-v).exp()); l } }
    }
    /// The policy's figure (before the softmax) for one choice, as numbered in the records.
    pub fn score(&self, l: &Look, s: usize, kind: u16) -> f32 {
        let d = l.wide; let q = &l.q[s * d..(s + 1) * d]; let (mv, mb) = match self { Net::Small(n) => (&n.mv, &n.mb), Net::Big { mv, mb, .. } => (mv, mb) };
        if kind >= 2000 { let t = &l.sw[(6 * s + (kind - 2000).min(5) as usize) * (d + 1)..][..d + 1]; q.iter().zip(t).map(|x| x.0 * x.1).sum::<f32>() + t[d] }
        else { let k = kind as usize; mb[k] + q.iter().zip(&mv[k * d..(k + 1) * d]).map(|x| x.0 * x.1).sum::<f32>() }
    }
    /// The shares over a side's choices.
    pub fn policy(&self, l: &Look, b: &Battle, s: SideId, acts: &[SlotAction]) -> Vec<f32> {
        let t = &b.state().side(s).team; let mut p: Vec<f32> = acts.iter().map(|a| self.score(l, s.index(), number(t, *a))).collect(); let top = p.iter().cloned().fold(f32::MIN, f32::max); let mut n = 0.0; for x in &mut p { *x = (*x - top).exp(); n += *x } for x in &mut p { *x /= n } p
    }
}
impl Small {
    pub fn read(path: &str) -> std::io::Result<Small> {
        let b = std::fs::read(path)?; let v: Vec<f32> = b.chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect(); let mut at = 0; let mut d = Shape { m: 96, h1: 256, h2: 48, q: 48, pair: false };
        if v.first() == Some(&7778.0) { let x: Vec<usize> = v[1..6].iter().map(|x| *x as usize).collect(); d = Shape { m: x[0], h1: x[1], h2: x[2], q: x[3], pair: x[4] == 1 }; at = 6 }
        let Shape { m, h1, h2, q, pair } = d; let hx = if pair { h1 / 2 } else { h1 }; let id = b.iter().fold(7u64, |h, x| (h ^ *x as u64).wrapping_mul(0x100000001B3));
        let mut t = |n: usize| { let s = v.get(at..at + n).unwrap_or_else(|| panic!("{path}: too short")).to_vec(); at += n; s }; let turn = |w: Vec<f32>, i: usize, o: usize| { let mut r = vec![0.0; i * o]; for a in 0..o { for b in 0..i { r[b * o + a] = w[a * i + b] } } r };
        let n = Small { d, id, mon: t(V_MON * m), act: t(V_ACT * 2 * h1), fld: t(V_FLD * 2 * h1), num: turn(t(8 * m), 8, m), num_b: t(m), place: (0..4).map(|_| turn(t(m * h1), m, h1)).collect(), b1: t(h1), l2: turn(t(hx * h2), hx, h2), l2_b: t(h2), out: t(h2), out_b: t(1),
            q: turn(t(hx * 2 * q), hx, 2 * q), q_b: t(2 * q), mv: t(2000 * q), mb: t(2000), sw: turn(t(m * (q + 1)), m, q + 1), sw_b: t(q + 1), wm: t(V_MON), wa: t(V_ACT), wf: t(V_FLD), wn: t(8) };
        assert_eq!(at, v.len(), "{path}: another shape"); Ok(n)
    }
    fn look(&self, f: &Feat) -> Look { KEEP.with(|k| self.see(f, &mut k.borrow_mut())) }
    fn one(&self, o: &mut Kept, e: &mut Vec<f32>, m: &[u16; MON], n: &[f32; NUM], place: usize) {
        let d = self.d.m; e.clear(); e.resize(d, 0.0); let mut w = 0.0; for &k in m { if k == 0 { break } w += self.wm[k as usize]; add(e, &self.mon[k as usize * d..(k as usize + 1) * d]) }
        if n[0] > 0.0 { w += n.iter().zip(&self.wn).map(|x| x.0 * x.1).sum::<f32>(); mul(e, &self.num, n); add(e, &self.num_b) } relu(e);
        o.c.clear(); o.c.resize(self.d.h1, 0.0); mul(&mut o.c, &self.place[place], e); o.sw.clear(); o.sw.extend_from_slice(&self.sw_b); mul(&mut o.sw, &self.sw, e); o.lin = w;
    }
    fn see(&self, f: &Feat, room: &mut Room) -> Look {
        let Shape { h1, q, pair, .. } = self.d; let Room { keep, e, a, b } = room; let mut lin = [0f32; 2]; a.clear(); a.extend_from_slice(&self.b1); let mut l = Look { value: 0.0, wide: q, sw: vec![0.0; 12 * (q + 1)], q: self.q_b.clone() };
        for s in 0..2 {
            for i in 0..6 {
                if f.mon[s][i][0] == 0 { continue }
                let place = 2 * s + (i > 0) as usize; let key = hash(self.id ^ place as u64, &f.mon[s][i], &f.num[s][i]); let c = &mut keep[(key >> 20) as usize % KEPT];
                if c.key != key { self.one(c, e, &f.mon[s][i], &f.num[s][i], place); c.key = key }
                lin[s] += c.lin; add(a, &c.c); l.sw[(6 * s + i) * (q + 1)..][..q + 1].copy_from_slice(&c.sw);
            }
            for (v, w, x) in [(&f.act[s][..], &self.act, &self.wa), (&f.fld[s][..], &self.fld, &self.wf)] { for &k in v { if k == 0 { break } let k = k as usize; lin[s] += x[k]; add(a, &w[(2 * k + s) * h1..(2 * k + s + 1) * h1]) } }
        }
        relu(a); if pair { let (x, y) = a.split_at_mut(h1 / 2); for (x, y) in x.iter_mut().zip(y) { *x *= *y } a.truncate(h1 / 2) }
        b.clear(); b.extend_from_slice(&self.l2_b); mul(b, &self.l2, a); relu(b);
        let v: f32 = lin[0] - lin[1] + self.out_b[0] + b.iter().zip(&self.out).map(|x| x.0 * x.1).sum::<f32>(); mul(&mut l.q, &self.q, a); l.value = 1.0 / (1.0 + (-v).exp()); l
    }
}
/// A choice's number in the records.
pub fn number(t: &[state::PokemonState], a: SlotAction) -> u16 {
    match a { SlotAction::Move { index, gimmick, .. } => t[0].moves.get(index as usize).map_or(0, |q| move_no(q.id)) + 1000 * gimmick.is_some() as u16, SlotAction::Switch(p) => 2000 + p as u16, SlotAction::Pass => 65535 }
}
