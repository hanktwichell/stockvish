//! The network: a win chance for side 0 and, for each side, how likely each choice is to be the one a search takes. Written by
//! `train/train.py` (`Net.dump`), whose shapes these are. The first layer is a sum of vectors, one for each Pokemon in its place and one
//! for each fact of the field; the Pokemon's are kept, since most stay as they are from one position to the next.
use crate::{big, feat::*};
use pikapro::*;

const M: usize = 96; const H1: usize = 256; const H2: usize = 48; const Q: usize = 48;
pub struct Small { mon: Vec<f32>, act: Vec<f32>, fld: Vec<f32>, num: Vec<f32>, num_b: Vec<f32>, place: Vec<Vec<f32>>, b1: Vec<f32>, l2: Vec<f32>, l2_b: Vec<f32>, out: Vec<f32>, out_b: Vec<f32>, q: Vec<f32>, q_b: Vec<f32>, mv: Vec<f32>, mb: Vec<f32>, sw: Vec<f32>, sw_b: Vec<f32>, wm: Vec<f32>, wa: Vec<f32>, wf: Vec<f32>, wn: Vec<f32>, id: u64 }
/// Either network.
pub enum Net { Small(Box<Small>), Big { net: big::Big, mv: Vec<f32>, mb: Vec<f32> } }
#[repr(align(32))] #[derive(Clone, Copy)] struct Al<const N: usize>([f32; N]);
/// What one look at a position gives: the value, and what the policy needs.
pub struct Look { pub value: f32, wide: usize, sw: Vec<f32>, q: Vec<f32> }

#[inline(always)] fn add(o: &mut [f32], x: &[f32]) { for (a, b) in o.iter_mut().zip(x) { *a += *b } }
#[inline(always)] fn relu(o: &mut [f32]) { for a in o { *a = a.max(0.0) } }
/// `w` holds the matrix by input column (turned round when read), so nothing is spent on inputs that are zero.
#[cfg(all(target_arch = "x86_64", target_feature = "avx2", target_feature = "fma"))]
#[inline(always)] fn mul(o: &mut [f32], w: &[f32], x: &[f32]) {
    use std::arch::x86_64::*; let n = o.len(); assert!(w.len() >= n * x.len() && x.len() <= 512);
    let mut nz = [0u16; 512]; let mut m = 0; for (i, v) in x.iter().enumerate() { nz[m] = i as u16; m += (*v != 0.0) as usize }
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
struct Kept { key: u64, lin: f32, sw: [f32; Q + 1], c: Al<H1> }
const KEPT: usize = 4096;
thread_local! { static KEEP: std::cell::RefCell<Vec<Kept>> = std::cell::RefCell::new((0..KEPT).map(|_| Kept { key: 0, lin: 0.0, sw: [0.0; Q + 1], c: Al([0.0; H1]) }).collect()) }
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
        let b = std::fs::read(path)?; let v: Vec<f32> = b.chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect(); let mut at = 0; let id = b.iter().fold(7u64, |h, x| (h ^ *x as u64).wrapping_mul(0x100000001B3));
        let mut t = |n: usize| { let s = v.get(at..at + n).unwrap_or_else(|| panic!("{path}: too short")).to_vec(); at += n; s }; let turn = |w: Vec<f32>, i: usize, o: usize| { let mut r = vec![0.0; i * o]; for a in 0..o { for b in 0..i { r[b * o + a] = w[a * i + b] } } r };
        let n = Small { id, mon: t(V_MON * M), act: t(V_ACT * 2 * H1), fld: t(V_FLD * 2 * H1), num: turn(t(8 * M), 8, M), num_b: t(M), place: (0..4).map(|_| turn(t(M * H1), M, H1)).collect(), b1: t(H1), l2: turn(t(H1 * H2), H1, H2), l2_b: t(H2), out: t(H2), out_b: t(1),
            q: turn(t(H1 * 2 * Q), H1, 2 * Q), q_b: t(2 * Q), mv: t(2000 * Q), mb: t(2000), sw: turn(t(M * (Q + 1)), M, Q + 1), sw_b: t(Q + 1), wm: t(V_MON), wa: t(V_ACT), wf: t(V_FLD), wn: t(8) };
        assert_eq!(at, v.len(), "{path}: another shape"); Ok(n)
    }
    pub fn look(&self, f: &Feat) -> Look { KEEP.with(|k| self.see(f, &mut k.borrow_mut())) }
    fn one(&self, o: &mut Kept, m: &[u16; MON], n: &[f32; NUM], place: usize) {
        let mut e = Al([0f32; M]); let mut w = 0.0; for &k in m { if k == 0 { break } w += self.wm[k as usize]; add(&mut e.0, &self.mon[k as usize * M..(k as usize + 1) * M]) }
        if n[0] > 0.0 { w += n.iter().zip(&self.wn).map(|x| x.0 * x.1).sum::<f32>(); mul(&mut e.0, &self.num, n); add(&mut e.0, &self.num_b) } relu(&mut e.0);
        o.c.0.fill(0.0); mul(&mut o.c.0, &self.place[place], &e.0); o.sw.copy_from_slice(&self.sw_b); mul(&mut o.sw, &self.sw, &e.0); o.lin = w;
    }
    fn see(&self, f: &Feat, keep: &mut [Kept]) -> Look {
        let mut lin = [0f32; 2]; let mut a = Al([0f32; H1]); a.0.copy_from_slice(&self.b1); let mut l = Look { value: 0.0, wide: Q, sw: vec![0.0; 12 * (Q + 1)], q: vec![0.0; 2 * Q] };
        for s in 0..2 {
            for i in 0..6 {
                if f.mon[s][i][0] == 0 { continue }
                let place = 2 * s + (i > 0) as usize; let key = hash(self.id ^ place as u64, &f.mon[s][i], &f.num[s][i]); let c = &mut keep[(key >> 20) as usize % KEPT];
                if c.key != key { self.one(c, &f.mon[s][i], &f.num[s][i], place); c.key = key }
                lin[s] += c.lin; add(&mut a.0, &c.c.0); l.sw[(6 * s + i) * (Q + 1)..][..Q + 1].copy_from_slice(&c.sw);
            }
            for (v, w, x) in [(&f.act[s][..], &self.act, &self.wa), (&f.fld[s][..], &self.fld, &self.wf)] { for &k in v { if k == 0 { break } let k = k as usize; lin[s] += x[k]; add(&mut a.0, &w[(2 * k + s) * H1..(2 * k + s + 1) * H1]) } }
        }
        relu(&mut a.0); let mut b = Al([0f32; H2]); b.0.copy_from_slice(&self.l2_b); mul(&mut b.0, &self.l2, &a.0); relu(&mut b.0);
        let v: f32 = lin[0] - lin[1] + self.out_b[0] + b.0.iter().zip(&self.out).map(|x| x.0 * x.1).sum::<f32>(); l.q.copy_from_slice(&self.q_b); mul(&mut l.q, &self.q, &a.0); l.value = 1.0 / (1.0 + (-v).exp()); l
    }
}
/// A choice's number in the records.
pub fn number(t: &[state::PokemonState], a: SlotAction) -> u16 {
    match a { SlotAction::Move { index, gimmick, .. } => t[0].moves.get(index as usize).map_or(0, |q| move_no(q.id)) + 1000 * gimmick.is_some() as u16, SlotAction::Switch(p) => 2000 + p as u16, SlotAction::Pass => 65535 }
}
