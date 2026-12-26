//! The network: a win chance for side 0 and, for each side, how likely each choice is to be the one a search takes. Written by
//! `train/train.py` (`Net.dump`), whose shapes these are.
use crate::feat::*;
use pikapro::*;

const M: usize = 96; const A: usize = 48; const G: usize = 16; const S: usize = 2 * M + A + G; const H1: usize = 128; const H2: usize = 64; const Q: usize = 48;
pub struct Net { mon: Vec<f32>, act: Vec<f32>, fld: Vec<f32>, num: Vec<f32>, num_b: Vec<f32>, bench: Vec<f32>, l1: Vec<f32>, l1_b: Vec<f32>, l2: Vec<f32>, l2_b: Vec<f32>, out: Vec<f32>, out_b: Vec<f32>, q: Vec<f32>, q_b: Vec<f32>, mv: Vec<f32>, mb: Vec<f32>, sw: Vec<f32>, sw_b: Vec<f32>, wm: Vec<f32>, wa: Vec<f32>, wf: Vec<f32>, wn: Vec<f32> }
#[repr(align(32))] #[derive(Clone, Copy)] struct Al<const N: usize>([f32; N]);
/// What one look at a position gives: the value, and what the policy needs.
pub struct Look { pub value: f32, h: [[Al<M>; 6]; 2], q: [[f32; Q]; 2] }

#[inline(always)] fn add(o: &mut [f32], x: &[f32]) { for (a, b) in o.iter_mut().zip(x) { *a += *b } }
#[inline(always)] fn axpy(o: &mut [f32], k: f32, x: &[f32]) { for (a, b) in o.iter_mut().zip(x) { *a += k * *b } }
#[inline(always)] fn relu(o: &mut [f32]) { for a in o { *a = a.max(0.0) } }
/// `w` holds the matrix by input column here (turned round when read), so nothing is spent on inputs that are zero.
#[inline(always)] fn mul(o: &mut [f32], w: &[f32], x: &[f32]) {
    let n = o.len(); let mut at = [0usize; 4]; let mut k = 0;
    for (i, v) in x.iter().enumerate() { if *v != 0.0 { at[k] = i; k += 1; if k == 4 { k = 0;
        let [a, b, c, d] = at.map(|i| &w[i * n..(i + 1) * n]); let [p, q, r, s] = at.map(|i| x[i]); for i in 0..n { o[i] += p * a[i] + q * b[i] + (r * c[i] + s * d[i]) } } } }
    for &i in &at[..k] { axpy(o, x[i], &w[i * n..(i + 1) * n]) }
}
/// Pokemon already worked out: most of them stay as they are from one position to the next.
struct Kept { key: Vec<u64>, h: Vec<Al<M>>, t: Vec<Al<M>>, lin: Vec<f32> }
const KEPT: usize = 4096;
thread_local! { static KEEP: std::cell::RefCell<Kept> = std::cell::RefCell::new(Kept { key: vec![0; KEPT], h: vec![Al([0.0; M]); KEPT], t: vec![Al([0.0; M]); KEPT], lin: vec![0.0; KEPT] }) }
#[inline(always)] fn hash(net: usize, m: &[u16; MON], n: &[f32; NUM]) -> u64 {
    let mut h = net as u64 | 1; let mut e = |x: u64| { h = (h ^ x).wrapping_mul(0x9E3779B97F4A7C15); h ^= h >> 29 };
    for c in m.chunks(4) { e(c.iter().fold(0, |a, b| a << 16 | *b as u64)) } for c in n.chunks_exact(2) { e((c[0].to_bits() as u64) << 32 | c[1].to_bits() as u64) } h | 1
}
impl Net {
    pub fn read(path: &str) -> std::io::Result<Net> {
        let b = std::fs::read(path)?; let v: Vec<f32> = b.chunks_exact(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect(); let mut at = 0;
        let mut t = |n: usize| { let s = v.get(at..at + n).unwrap_or_else(|| panic!("{path}: too short")).to_vec(); at += n; s }; let turn = |w: Vec<f32>, i: usize, o: usize| { let mut r = vec![0.0; i * o]; for a in 0..o { for b in 0..i { r[b * o + a] = w[a * i + b] } } r };
        let n = Net { mon: t(V_MON * M), act: t(V_ACT * A), fld: t(V_FLD * G), num: turn(t(8 * M), 8, M), num_b: t(M), bench: turn(t(M * M), M, M), l1: turn(t(2 * S * H1), 2 * S, H1), l1_b: t(H1), l2: turn(t(H1 * H2), H1, H2), l2_b: t(H2), out: t(H2), out_b: t(1),
            q: turn(t(H1 * 2 * Q), H1, 2 * Q), q_b: t(2 * Q), mv: t(2000 * Q), mb: t(2000), sw: turn(t(M * (Q + 1)), M, Q + 1), sw_b: t(Q + 1), wm: t(V_MON), wa: t(V_ACT), wf: t(V_FLD), wn: t(8) };
        assert_eq!(at, v.len(), "{path}: another shape"); Ok(n)
    }
    pub fn look(&self, f: &Feat) -> Look { KEEP.with(|k| self.see(f, &mut k.borrow_mut())) }
    fn see(&self, f: &Feat, keep: &mut Kept) -> Look {
        let mut lin = [0f32; 2]; let mut h = [[Al([0.0; M]); 6]; 2]; let mut x = Al([0f32; 2 * S]);
        for s in 0..2 {
            let o = &mut x.0[s * S..(s + 1) * S]; let (o0, r) = o.split_at_mut(M); let (o1, r) = r.split_at_mut(M); let (o2, o3) = r.split_at_mut(A);
            for i in 0..6 {
                if f.mon[s][i][0] == 0 { continue }
                let key = hash(self as *const Net as usize, &f.mon[s][i], &f.num[s][i]); let c = (key >> 20) as usize % KEPT;
                if keep.key[c] != key {
                    let e = &mut keep.h[c].0; e.fill(0.0); let mut w = 0.0; for &k in &f.mon[s][i] { if k == 0 { break } w += self.wm[k as usize]; add(e, &self.mon[k as usize * M..(k as usize + 1) * M]) }
                    let n = &f.num[s][i]; if n[0] > 0.0 { w += n.iter().zip(&self.wn).map(|x| x.0 * x.1).sum::<f32>(); mul(e, &self.num, n); add(e, &self.num_b) } relu(e);
                    let t = &mut keep.t[c].0; t.fill(0.0); mul(t, &self.bench, &keep.h[c].0); relu(t); keep.lin[c] = w; keep.key[c] = key;
                }
                lin[s] += keep.lin[c]; h[s][i] = keep.h[c]; if i == 0 { o0.copy_from_slice(&keep.h[c].0) } else { add(o1, &keep.t[c].0) }
            }
            for &k in &f.act[s] { if k == 0 { break } lin[s] += self.wa[k as usize]; add(o2, &self.act[k as usize * A..(k as usize + 1) * A]) } relu(o2);
            for &k in &f.fld[s] { if k == 0 { break } lin[s] += self.wf[k as usize]; add(o3, &self.fld[k as usize * G..(k as usize + 1) * G]) } relu(o3);
        }
        let mut a = Al([0f32; H1]); a.0.copy_from_slice(&self.l1_b); mul(&mut a.0, &self.l1, &x.0); relu(&mut a.0);
        let mut b = Al([0f32; H2]); b.0.copy_from_slice(&self.l2_b); mul(&mut b.0, &self.l2, &a.0); relu(&mut b.0);
        let v: f32 = lin[0] - lin[1] + self.out_b[0] + b.0.iter().zip(&self.out).map(|x| x.0 * x.1).sum::<f32>(); let mut q = Al([0f32; 2 * Q]); q.0.copy_from_slice(&self.q_b); mul(&mut q.0, &self.q, &a.0);
        let mut qs = [[0.0; Q]; 2]; qs[0].copy_from_slice(&q.0[..Q]); qs[1].copy_from_slice(&q.0[Q..]);
        Look { value: 1.0 / (1.0 + (-v).exp()), h, q: qs }
    }
    /// The policy's figure (before the softmax) for one choice, as numbered in the records.
    pub fn score(&self, l: &Look, s: usize, kind: u16) -> f32 {
        let q = &l.q[s];
        if kind >= 2000 { let mut t = [0f32; Q + 1]; t.copy_from_slice(&self.sw_b); mul(&mut t, &self.sw, &l.h[s][(kind - 2000).min(5) as usize].0); q.iter().zip(&t).map(|x| x.0 * x.1).sum::<f32>() + t[Q] }
        else { let k = kind as usize; self.mb[k] + q.iter().zip(&self.mv[k * Q..(k + 1) * Q]).map(|x| x.0 * x.1).sum::<f32>() }
    }
    /// The shares over a side's choices.
    pub fn policy(&self, l: &Look, b: &Battle, s: SideId, acts: &[SlotAction]) -> Vec<f32> {
        let t = &b.state().side(s).team; let mut p: Vec<f32> = acts.iter().map(|a| self.score(l, s.index(), number(t, *a))).collect(); let top = p.iter().cloned().fold(f32::MIN, f32::max); let mut n = 0.0; for x in &mut p { *x = (*x - top).exp(); n += *x } for x in &mut p { *x /= n } p
    }
}
/// A choice's number in the records.
pub fn number(t: &[state::PokemonState], a: SlotAction) -> u16 {
    match a { SlotAction::Move { index, gimmick, .. } => t[0].moves.get(index as usize).map_or(0, |q| move_no(q.id)) + 1000 * gimmick.is_some() as u16, SlotAction::Switch(p) => 2000 + p as u16, SlotAction::Pass => 65535 }
}
