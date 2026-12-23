//! The large network, run by hand (`train/model.py`, `Big`): ten tokens (each side's four Pokémon and its field),
//! attention with a bias from what each can do to each, one pass for both points of view.
use crate::net::Mat;

/// A weight matrix cut into strips of 32 outputs, so that all tokens go through it at once.
pub struct Pack { pub i: usize, pub o: usize, w: Vec<f32>, pub b: Vec<f32> }
impl Pack {
    pub fn new(m: &Mat, b: Vec<f32>) -> Pack {
        assert!(m.o % 32 == 0 && (b.is_empty() || b.len() == m.o), "width {} is not a multiple of 32", m.o);
        let mut w = vec![0.0; m.i * m.o];
        for p in 0..m.o / 32 { for j in 0..m.i { let at = (p * m.i + j) * 32; w[at..at + 32].copy_from_slice(&m.w[j * m.o + p * 32..j * m.o + p * 32 + 32]) } }
        Pack { i: m.i, o: m.o, w, b }
    }
    /// out = x·W + b for `n` rows.
    pub fn run(&self, n: usize, x: &[f32], out: &mut [f32]) {
        assert!(x.len() >= n * self.i && out.len() >= n * self.o);
        for t in 0..n { if self.b.is_empty() { out[t * self.o..(t + 1) * self.o].fill(0.0) } else { out[t * self.o..(t + 1) * self.o].copy_from_slice(&self.b) } }
        #[cfg(target_arch = "x86_64")]
        if std::is_x86_feature_detected!("avx512f") { return unsafe { self.go512(n, x, out) }; }
        #[cfg(target_arch = "x86_64")]
        if std::is_x86_feature_detected!("avx2") && std::is_x86_feature_detected!("fma") { return unsafe { self.go256(n, x, out) }; }
        self.plain(n, x, out, false)
    }
    #[inline(always)]
    fn plain(&self, n: usize, x: &[f32], out: &mut [f32], fma: bool) {
        for p in 0..self.o / 32 { for t in 0..n {
            let r = &mut out[t * self.o + p * 32..t * self.o + p * 32 + 32]; let mut a = [0f32; 32]; a.copy_from_slice(r);
            for j in 0..self.i { let v = x[t * self.i + j]; let w: &[f32; 32] = self.w[(p * self.i + j) * 32..(p * self.i + j) * 32 + 32].try_into().unwrap(); for q in 0..32 { a[q] = if fma { w[q].mul_add(v, a[q]) } else { a[q] + w[q] * v } } }
            r.copy_from_slice(&a);
        } }
    }
    #[cfg(target_arch = "x86_64")]
    #[target_feature(enable = "avx2,fma")]
    unsafe fn go256(&self, n: usize, x: &[f32], out: &mut [f32]) { self.plain(n, x, out, true) }
    #[cfg(target_arch = "x86_64")]
    #[target_feature(enable = "avx512f")]
    unsafe fn go512(&self, n: usize, x: &[f32], out: &mut [f32]) {
        let mut t = 0;
        while t < n {
            let k = (n - t).min(10);
            let (x, o) = (x.as_ptr().add(t * self.i), out.as_mut_ptr().add(t * self.o));
            match k { 1 => self.k512::<1>(x, o), 2 => self.k512::<2>(x, o), 3 => self.k512::<3>(x, o), 4 => self.k512::<4>(x, o), 5 => self.k512::<5>(x, o), 6 => self.k512::<6>(x, o), 7 => self.k512::<7>(x, o), 8 => self.k512::<8>(x, o), 9 => self.k512::<9>(x, o), _ => self.k512::<10>(x, o) }
            t += k;
        }
    }
    #[cfg(target_arch = "x86_64")]
    #[target_feature(enable = "avx512f")]
    #[inline]
    unsafe fn k512<const N: usize>(&self, x: *const f32, out: *mut f32) {
        use std::arch::x86_64::*;
        let (i, o) = (self.i, self.o);
        for p in 0..o / 32 {
            let mut a = [[_mm512_setzero_ps(); 2]; N];
            for t in 0..N { for q in 0..2 { a[t][q] = _mm512_loadu_ps(out.add(t * o + p * 32 + q * 16)) } }
            let mut w = self.w.as_ptr().add(p * i * 32);
            for j in 0..i {
                let (w0, w1) = (_mm512_loadu_ps(w), _mm512_loadu_ps(w.add(16)));
                for t in 0..N { let v = _mm512_set1_ps(*x.add(t * i + j)); a[t][0] = _mm512_fmadd_ps(w0, v, a[t][0]); a[t][1] = _mm512_fmadd_ps(w1, v, a[t][1]); }
                w = w.add(32);
            }
            for t in 0..N { for q in 0..2 { _mm512_storeu_ps(out.add(t * o + p * 32 + q * 16), a[t][q]) } }
        }
    }
}

pub struct Norm { pub w: Vec<f32>, pub b: Vec<f32> }
impl Norm {
    fn run(&self, n: usize, x: &[f32], out: &mut [f32]) {
        let d = self.w.len();
        for t in 0..n {
            let x = &x[t * d..(t + 1) * d];
            let m = sum(x) / d as f32;
            let mut s = [0f32; 16]; for c in x.chunks_exact(16) { for q in 0..16 { let y = c[q] - m; s[q] += y * y } }
            let k = 1.0 / (s.iter().sum::<f32>() / d as f32 + 1e-5).sqrt();
            for (((o, x), w), b) in out[t * d..(t + 1) * d].iter_mut().zip(x).zip(&self.w).zip(&self.b) { *o = (x - m) * k * w + b }
        }
    }
}
fn sum(x: &[f32]) -> f32 { let mut s = [0f32; 16]; for c in x.chunks_exact(16) { for q in 0..16 { s[q] += c[q] } } s.iter().sum() }
fn dot(x: &[f32], y: &[f32]) -> f32 { let mut s = [0f32; 16]; for (c, d) in x.chunks_exact(16).zip(y.chunks_exact(16)) { for q in 0..16 { s[q] += c[q] * d[q] } } s.iter().sum() }

pub struct Layer { pub n1: Norm, pub n2: Norm, pub qkv: Pack, pub out: Pack, pub f1: Pack, pub f2: Pack }
pub struct Big {
    pub d: usize, pub hd: usize, pub layers: Vec<Layer>, pub nf: Norm,
    /// Attention biases: per layer, kind of pair and head; and from the pair's seven facts.
    pub rel: Vec<f32>, pub edge: Mat,
    pub fld: Mat, pub fldb: Vec<f32>,
    pub v1: Pack, pub val: Vec<f32>,
}
fn kind(i: usize, j: usize) -> usize {
    if i == j { return 6; }
    let same = i / 5 == j / 5;
    match (i % 5 == 4, j % 5 == 4) { (false, false) => 1 - same as usize, (false, true) => 3 - same as usize, (true, false) => 5 - same as usize, _ => 3 }
}
thread_local! { static ROOM: std::cell::RefCell<Vec<Vec<f32>>> = const { std::cell::RefCell::new(vec![]) }; }

impl Big {
    /// Runs the tokens in place. `on`: which places hold something. `rel(s, i, j)`: the seven facts of side s's i against j.
    pub fn run(&self, x: &mut [f32], on: &[bool; 10], facts: impl Fn(usize, usize, usize) -> [f32; 7]) {
        let d = self.d; let hd = self.hd; let w = d / hd; let nl = self.layers.len();
        let live: Vec<usize> = (0..10).filter(|&i| on[i]).collect(); let n = live.len();
        ROOM.with(|r| {
            let mut r = r.borrow_mut();
            let ff = self.layers[0].f1.o;
            if r.len() < 6 { *r = vec![vec![]; 6] }
            let mut take = |k: usize, n: usize| { let mut v = std::mem::take(&mut r[k]); if v.len() < n { v.resize(n, 0.0) } v };
            let (mut z, mut y, mut q, mut a, mut f, mut bias) = (take(0, 10 * d), take(1, 10 * d), take(2, 30 * d), take(3, 10 * d), take(4, 10 * ff), take(5, nl * hd * 100));
            for (k, &i) in live.iter().enumerate() { z[k * d..(k + 1) * d].copy_from_slice(&x[i * d..(i + 1) * d]) }
            // biases, laid out layer · head · to · from
            for (ka, &i) in live.iter().enumerate() { for (kb, &j) in live.iter().enumerate() {
                let kd = kind(i, j);
                let mut e = [0f32; 64];
                if kd == 1 { let v = facts(i / 5, i % 5, j % 5); for (q, c) in v.iter().enumerate() { if *c != 0.0 { for (a, b) in e[..nl * hd].iter_mut().zip(&self.edge.w[q * nl * hd..]) { *a += c * b } } } }
                for l in 0..nl { for h in 0..hd { bias[((l * hd + h) * n + ka) * n + kb] = self.rel[(l * 7 + kd) * hd + h] + e[l * hd + h] } }
            } }
            let sc = 1.0 / (w as f32).sqrt();
            for (l, t) in self.layers.iter().enumerate() {
                t.n1.run(n, &z, &mut y);
                t.qkv.run(n, &y, &mut q);
                a[..n * d].fill(0.0);
                for h in 0..hd { for i in 0..n {
                    let qi = &q[i * 3 * d + h * w..i * 3 * d + h * w + w];
                    let mut p = [0f32; 16]; let mut m = f32::MIN;
                    for j in 0..n { p[j] = dot(qi, &q[j * 3 * d + d + h * w..j * 3 * d + d + h * w + w]) * sc + bias[((l * hd + h) * n + i) * n + j]; m = m.max(p[j]) }
                    for j in n..16 { p[j] = -1e9 }
                    let mut t = 0.0; exps(&mut p, m); for j in 0..n { t += p[j] }
                    let o = &mut a[i * d + h * w..i * d + h * w + w];
                    for j in 0..n { let c = p[j] / t; for (o, v) in o.iter_mut().zip(&q[j * 3 * d + 2 * d + h * w..j * 3 * d + 2 * d + h * w + w]) { *o += c * v } }
                } }
                t.out.run(n, &a, &mut y);
                for (a, b) in z[..n * d].iter_mut().zip(&y[..n * d]) { *a += b }
                t.n2.run(n, &z, &mut y);
                t.f1.run(n, &y, &mut f);
                for v in f[..n * ff].iter_mut() { *v = v.max(0.0) }
                t.f2.run(n, &f, &mut y);
                for (a, b) in z[..n * d].iter_mut().zip(&y[..n * d]) { *a += b }
            }
            self.nf.run(n, &z, &mut y);
            x.fill(0.0);
            for (k, &i) in live.iter().enumerate() { x[i * d..(i + 1) * d].copy_from_slice(&y[k * d..(k + 1) * d]) }
            for (k, v) in [z, y, q, a, f, bias].into_iter().enumerate() { r[k] = v }
        })
    }
    /// Side 0's win chance as a logit.
    pub fn logit(&self, x: &[f32]) -> f32 {
        let d = self.d;
        let mut s = vec![0f32; 8 * d];
        for t in 0..2 {
            let mut m = vec![0f32; d];
            for i in 0..4 { for (a, b) in m.iter_mut().zip(&x[(t * 5 + i) * d..(t * 5 + i + 1) * d]) { *a += b } }
            let g = &x[(t * 5 + 4) * d..(t * 5 + 5) * d];
            for at in [t * 2 * d, 4 * d + (1 - t) * 2 * d] { s[at..at + d].copy_from_slice(g); s[at + d..at + 2 * d].copy_from_slice(&m) }
        }
        let k = self.v1.o; let mut h = vec![0f32; 2 * k]; self.v1.run(2, &s, &mut h);
        let mut v = [0f32; 2]; for t in 0..2 { for j in 0..k { v[t] += h[t * k + j].max(0.0) * self.val[j] } }
        (v[0] - v[1]) * 0.5
    }
}
/// e^(p - m) for sixteen numbers no greater than m, good to about 1e-7 of the largest.
#[inline]
fn exps(p: &mut [f32; 16], m: f32) {
    for v in p.iter_mut() {
        let x = ((*v - m).max(-60.0)) * std::f32::consts::LOG2_E;
        let i = x.floor(); let f = (x - i) * std::f32::consts::LN_2;
        let e = 1.0 + f * (1.0 + f * (0.5 + f * (1.0 / 6.0 + f * (1.0 / 24.0 + f * (1.0 / 120.0 + f / 720.0 * 1.06)))));
        *v = e * f32::from_bits(((i as i32 + 127) << 23) as u32);
    }
}
