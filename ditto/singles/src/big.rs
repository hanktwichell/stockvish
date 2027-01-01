//! The larger network (`train/big.py`, `Big.dump`): fourteen tokens (a side's six Pokemon, the other's, each side's field) and attention
//! between them, read once from each side's eyes. Every product goes through one kernel, four rows by sixteen columns.
use crate::{feat::*, net::{back, cent, facts, mul, On, KP}, pair};

const T: usize = 14; const DM: usize = 256; const HM: usize = 128;
/// A matrix in panels of sixteen outputs (padded), each panel by input; with its bias.
struct Mat { i: usize, o: usize, w: Vec<f32>, b: Vec<f32> }
pub struct Big { /// Readings of a position: from both sides' eyes, or side 0's only.
    reads: usize, d: usize, heads: usize, mon: Vec<f32>, act: Vec<f32>, fld: Vec<f32>, num: Mat, place: Vec<f32>, layers: Vec<Layer>, n: Norm, v1: Mat, v2: Mat, q: Mat, sw: Mat, sb: Mat, two: Option<Two> }
/// Damage and speed facts (`pair`), by who of the two is out: a small layer of width `p` for each two Pokemon that could meet, its sum over the foe's into the Pokemon's token; and what they add to a move's and a switch's vector. By input.
struct Two { p: usize, p1: Vec<f32>, p0: Vec<f32>, p2: Vec<f32>, pm: Vec<f32>, pm_b: Vec<f32>, ps: Vec<f32>, ps_b: Vec<f32> }
struct Layer { n1: Norm, n2: Norm, qkv: Mat, o: Mat, f1: Mat, f2: Mat }
struct Norm { a: Vec<f32>, b: Vec<f32> }
/// Reads weights one after another.
pub struct Reader<'a> { pub v: &'a [f32], pub at: usize }
impl Reader<'_> {
    pub fn take(&mut self, n: usize) -> Vec<f32> { let s = self.v.get(self.at..self.at + n).expect("a network of this shape").to_vec(); self.at += n; s }
    fn mat(&mut self, i: usize, o: usize) -> Mat {
        let w = self.take(i * o); let mut b = self.take(o); let p = o.div_ceil(16); b.resize(p * 16, 0.0); let mut r = vec![0.0; p * i * 16];
        for y in 0..o { for x in 0..i { r[(y / 16 * i + x) * 16 + y % 16] = w[y * i + x] } } Mat { i, o, w: r, b }
    }
    fn norm(&mut self, d: usize) -> Norm { Norm { a: self.take(d), b: self.take(d) } }
}
/// `kernel` for processors with registers of sixteen: the same sums in the same order, so the same figures to the last bit.
/// # Safety
/// The machine has AVX-512F, and the lengths `kernel` checks hold.
#[cfg(all(target_arch = "x86_64", target_feature = "avx2", target_feature = "fma"))]
#[target_feature(enable = "avx512f")] unsafe fn wide(out: *mut f32, op: usize, x: *const f32, xp: usize, rows: usize, w: *const f32, i: usize) {
    #[inline(always)] unsafe fn block<const R: usize>(o: *mut f32, op: usize, xs: *const f32, xp: usize, wp: *const f32, i: usize) { unsafe {
        use std::arch::x86_64::*; let mut a = [_mm512_setzero_ps(); R]; for k in 0..R { a[k] = _mm512_loadu_ps(o.add(k * op)) }
        for j in 0..i { let l = _mm512_loadu_ps(wp.add(j * 16)); for k in 0..R { a[k] = _mm512_fmadd_ps(_mm512_set1_ps(*xs.add(k * xp + j)), l, a[k]) } }
        for k in 0..R { _mm512_storeu_ps(o.add(k * op), a[k]) }
    } }
    // `P` panels of a single row at once
    #[inline(always)] unsafe fn row<const P: usize>(o: *mut f32, xs: *const f32, wp: *const f32, i: usize) { unsafe {
        use std::arch::x86_64::*; let mut a = [_mm512_setzero_ps(); P]; for k in 0..P { a[k] = _mm512_loadu_ps(o.add(k * 16)) }
        for j in 0..i { let v = _mm512_set1_ps(*xs.add(j)); for k in 0..P { a[k] = _mm512_fmadd_ps(v, _mm512_loadu_ps(wp.add((k * i + j) * 16)), a[k]) } }
        for k in 0..P { _mm512_storeu_ps(o.add(k * 16), a[k]) }
    } }
    if rows == 1 { unsafe { let ps = op / 16; let mut p = 0; while p + 6 <= ps { row::<6>(out.add(p * 16), x, w.add(p * i * 16), i); p += 6 } while p < ps { row::<1>(out.add(p * 16), x, w.add(p * i * 16), i); p += 1 } } return }
    // fourteen rows at once: the tokens of one reading
    unsafe { let ps = op / 16; let mut p = 0;
        while p < ps { let wp = w.add(p * i * 16); let mut r = 0; let (o, q) = (|r: usize| out.add(r * op + p * 16), |r: usize| x.add(r * xp));
            while r + 14 <= rows { block::<14>(o(r), op, q(r), xp, wp, i); r += 14 }
            while r + 4 <= rows { block::<4>(o(r), op, q(r), xp, wp, i); r += 4 }
            while r < rows { block::<1>(o(r), op, q(r), xp, wp, i); r += 1 } p += 1 } }
}
/// `out[r] += x[r] * panels` for `rows` rows; `out` has `op` places a row, a multiple of 16.
#[cfg(all(target_arch = "x86_64", target_feature = "avx2", target_feature = "fma"))]
#[inline] fn kernel(out: &mut [f32], op: usize, x: &[f32], xp: usize, rows: usize, w: &[f32], i: usize) {
    use std::arch::x86_64::*; assert!(op % 16 == 0 && rows > 0 && i <= xp && out.len() >= rows * op && x.len() >= (rows - 1) * xp + i && w.len() >= op * i);
    // SAFETY: the machine has these instructions; the lengths are checked above
    if std::arch::is_x86_feature_detected!("avx512f") { return unsafe { wide(out.as_mut_ptr(), op, x.as_ptr(), xp, rows, w.as_ptr(), i) } }
    // all places below lie within the lengths checked above
    unsafe { for p in 0..op / 16 {
        let wp = w.as_ptr().add(p * i * 16); let mut r = 0;
        while r + 4 <= rows {
            let o = out.as_mut_ptr().add(r * op + p * 16); let xs = x.as_ptr().add(r * xp); let mut a = [[_mm256_setzero_ps(); 2]; 4]; for k in 0..4 { a[k] = [_mm256_loadu_ps(o.add(k * op)), _mm256_loadu_ps(o.add(k * op + 8))] }
            for j in 0..i { let (l, h) = (_mm256_loadu_ps(wp.add(j * 16)), _mm256_loadu_ps(wp.add(j * 16 + 8))); for k in 0..4 { let v = _mm256_broadcast_ss(&*xs.add(k * xp + j)); a[k][0] = _mm256_fmadd_ps(v, l, a[k][0]); a[k][1] = _mm256_fmadd_ps(v, h, a[k][1]) } }
            for k in 0..4 { _mm256_storeu_ps(o.add(k * op), a[k][0]); _mm256_storeu_ps(o.add(k * op + 8), a[k][1]) } r += 4;
        }
        while r < rows {
            let o = out.as_mut_ptr().add(r * op + p * 16); let xs = x.as_ptr().add(r * xp); let (mut a, mut b) = (_mm256_loadu_ps(o), _mm256_loadu_ps(o.add(8)));
            for j in 0..i { let v = _mm256_broadcast_ss(&*xs.add(j)); a = _mm256_fmadd_ps(v, _mm256_loadu_ps(wp.add(j * 16)), a); b = _mm256_fmadd_ps(v, _mm256_loadu_ps(wp.add(j * 16 + 8)), b) }
            _mm256_storeu_ps(o, a); _mm256_storeu_ps(o.add(8), b); r += 1;
        }
    } }
}
#[cfg(not(all(target_arch = "x86_64", target_feature = "avx2", target_feature = "fma")))]
fn kernel(out: &mut [f32], op: usize, x: &[f32], xp: usize, rows: usize, w: &[f32], i: usize) {
    for r in 0..rows { for p in 0..op / 16 { for j in 0..i { let v = x[r * xp + j]; for k in 0..16 { out[r * op + p * 16 + k] += v * w[(p * i + j) * 16 + k] } } } }
}
impl Mat {
    /// Each of `rows` rows of `x` (`xp` places each) through the matrix, into rows of `self.pad()`.
    fn go(&self, out: &mut [f32], x: &[f32], xp: usize, rows: usize) { let p = self.pad(); for r in out[..rows * p].chunks_exact_mut(p) { r.copy_from_slice(&self.b) } kernel(out, p, x, xp, rows, &self.w, self.i) }
    fn pad(&self) -> usize { self.b.len() }
}
#[inline(always)] fn add(o: &mut [f32], x: &[f32]) { for (a, b) in o.iter_mut().zip(x) { *a += *b } }
#[inline(always)] fn relu(o: &mut [f32]) { for a in o { *a = a.max(0.0) } }
#[inline(always)] fn total(l: [f32; 16]) -> f32 { l.iter().sum() }
impl Norm {
    fn go(&self, o: &mut [f32], x: &[f32], d: usize) {
        for (o, x) in o.chunks_exact_mut(d).zip(x.chunks_exact(d)) {
            let mut s = [0f32; 16]; for c in x.chunks_exact(16) { for k in 0..16 { s[k] += c[k] } } let m = total(s) / d as f32;
            let mut s = [0f32; 16]; for c in x.chunks_exact(16) { for k in 0..16 { s[k] += (c[k] - m) * (c[k] - m) } } let r = 1.0 / (total(s) / d as f32 + 1e-5).sqrt();
            for ((o, x), (a, b)) in o.iter_mut().zip(x).zip(self.a.iter().zip(&self.b)) { *o = (x - m) * r * a + b }
        }
    }
}
/// The first T of a row of sixteen turned into shares.
#[inline(always)] fn softmax(r: &mut [f32]) {
    let r: &mut [f32; 16] = r.try_into().unwrap(); let top = r[..T].iter().fold(f32::MIN, |a, b| a.max(*b)); r[T..].fill(f32::MIN);
    for x in r.iter_mut() {
        let t = (*x - top).max(-60.0) * std::f32::consts::LOG2_E; let n = t.round_ties_even(); let f = t - n;
        let p = 1.0 + f * (0.693_147_2 + f * (0.240_226_5 + f * (0.055_504_11 + f * (0.009_618_13 + f * (0.001_333_36 + f * 0.000_154_0)))));
        // n lies between -87 and 0
        *x = f32::from_bits(((unsafe { n.to_int_unchecked::<i32>() } + 127) << 23) as u32) * p;
    }
    r[T..].fill(0.0); let s = 1.0 / total(*r); for x in r { *x *= s }
}
struct Room { x: Vec<f32>, y: Vec<f32>, z: Vec<f32>, h: Vec<f32> }
thread_local! { static ROOM: std::cell::RefCell<Room> = std::cell::RefCell::new(Room { x: vec![0.0; 2 * T * DM], y: vec![0.0; 2 * T * DM], z: vec![0.0; 2 * T * 3 * DM], h: vec![0.0; 2 * T * 2 * DM] }) }
impl Big {
    pub fn read(r: &mut Reader) -> Big {
        let h = r.take(4); let p = if h[0] == 7776.0 { r.take(1)[0] as usize } else { 0 }; let (d, layers, heads) = (h[1] as usize, h[2] as usize % 100, h[3] as usize); let reads = if h[2] >= 100.0 { 1 } else { 2 }; assert!(d % 16 == 0 && d <= DM && d % heads == 0 && d / heads <= HM, "a size this code takes");
        let mut b = Big { two: None, reads, d, heads, mon: r.take(V_MON * d), act: r.take(V_ACT * d), fld: r.take(V_FLD * d), num: r.mat(8, d), place: r.take(6 * d), layers: (0..layers).map(|_| Layer { n1: r.norm(d), n2: r.norm(d), qkv: r.mat(d, 3 * d), o: r.mat(d, d), f1: r.mat(d, 2 * d), f2: r.mat(2 * d, d) }).collect(),
            n: r.norm(d), v1: r.mat(3 * d, d), v2: r.mat(d, 1), q: r.mat(3 * d, d), sw: r.mat(d, d), sb: r.mat(d, 1) };
        if p > 0 { let turn = |w: Vec<f32>| { let o = d + 1; let mut r = vec![0.0; w.len()]; for y in 0..o { for x in 0..KP { r[x * o + y] = w[y * KP + x] } } r };
            b.two = Some(Two { p, p1: r.take(4 * KP * p), p0: r.take(4 * p), p2: r.take(4 * p * d), pm: turn(r.take((d + 1) * KP)), pm_b: r.take(d + 1), ps: turn(r.take((d + 1) * KP)), ps_b: r.take(d + 1) }) }
        b
    }
    pub(crate) fn pm(&self) -> Option<(&Vec<f32>, &Vec<f32>)> { self.two.as_ref().map(|w| (&w.pm, &w.pm_b)) }
    pub fn width(&self) -> usize { self.d }
    /// The value's score before the sigmoid; `q`: a vector for each side; `sw`: for each side and place a vector and a figure of its own.
    pub(crate) fn look(&self, f: &Feat, q: &mut [f32], sw: &mut [f32]) -> (f32, Option<Box<On>>) { ROOM.with(|r| self.see(f, q, sw, &mut r.borrow_mut())) }
    fn see(&self, f: &Feat, q: &mut [f32], sw: &mut [f32], room: &mut Room) -> (f32, Option<Box<On>>) {
        let d = self.d; let n = self.reads * T; let Room { x, y, z, h } = room; let (x, y) = (&mut x[..2 * T * d], &mut y[..n * d]); x.fill(0.0);
        // side 0's reading: its six, the other's six, the two fields; then side 1's, from the same vectors
        for s in 0..2 {
            for i in 0..6 {
                let t = &mut x[(6 * s + i) * d..][..d];
                if f.num[s][i][0] > 0.0 { self.num.go(t, &f.num[s][i], 8, 1); for &k in &f.mon[s][i] { if k == 0 { break } add(t, &self.mon[k as usize * d..][..d]) } relu(t) }
                if i == 0 { for &k in &f.act[s] { if k == 0 { break } add(t, &self.act[k as usize * d..][..d]) } }
            }
            let t = &mut x[(12 + s) * d..][..d]; for &k in &f.fld[s] { if k == 0 { break } add(t, &self.fld[k as usize * d..][..d]) }
        }
        // the pairs, from side 0's eyes and turned round for side 1's
        let (mut on, mut met) = (None, [[[0f32; KP]; 6]; 2]);
        if let Some(w) = &self.two {
            let (t, p) = pair::all(f); let mut h = [[0f32; 64]; 4]; let h1 = &mut h[0]; assert!(w.p <= h1.len());
            for s in 0..2 { for i in 0..6 { let mut sum = [[0f32; 64]; 2]; let mut any = [false; 2];
                for j in 0..6 {
                    let (a, b) = if s == 0 { (i, j) } else { (j, i) }; let mut z = facts(cent(p.best[0][a][b]), cent(p.best[1][b][a]), p.fast[0][a][b] as i8); if s == 1 { z = back(&z) } if j == 0 { met[s][i] = z }
                    if z.iter().all(|x| *x == 0.0) { continue } let k = 2 * (i > 0) as usize + (j > 0) as usize; let u = &mut h1[..w.p]; u.copy_from_slice(&w.p0[k * w.p..][..w.p]); mul(u, &w.p1[k * KP * w.p..][..KP * w.p], &z); relu(u); add(&mut sum[(j > 0) as usize][..w.p], u); any[(j > 0) as usize] = true;
                }
                for j in 0..2 { if any[j] { let k = 2 * (i > 0) as usize + j; mul(&mut x[(6 * s + i) * d..][..d], &w.p2[k * w.p * d..][..w.p * d], &sum[j][..w.p]) } }
            } }
            let [a, b] = t; let first = |t: [Option<pair::M>; 6]| { let [a, ..] = t; a }; on = Some(Box::new(On { t: [first(a), first(b)], x: [met[0][0], met[1][0]] }));
        }
        if self.reads == 2 { let (a, b) = x.split_at_mut(T * d); b[..6 * d].copy_from_slice(&a[6 * d..12 * d]); b[6 * d..12 * d].copy_from_slice(&a[..6 * d]); b[12 * d..13 * d].copy_from_slice(&a[13 * d..]); b[13 * d..].copy_from_slice(&a[12 * d..13 * d]) } let x = &mut x[..n * d];
        for (t, v) in x.chunks_exact_mut(d).enumerate() { let p = match t % T { 0 => 0, 1..=5 => 1, 6 => 2, 7..=11 => 3, 12 => 4, _ => 5 }; add(v, &self.place[p * d..][..d]) }
        for l in &self.layers {
            l.n1.go(y, x, d); l.qkv.go(z, y, d, n); self.attend(z, y); let o = &mut h[..n * d]; l.o.go(o, y, d, n); add(x, o);
            l.n2.go(y, x, d); let g = &mut h[..n * 2 * d]; l.f1.go(g, y, d, n); relu(g); l.f2.go(y, g, 2 * d, n); add(x, y);
        }
        self.n.go(y, x, d); let mut v = [0f32; 2]; let mut g = [0f32; 3 * DM]; let mut u = [0f32; DM]; let mut one = [0f32; 16];
        for s in 0..2 {
            // with one reading side 1's own are the second six
            let (t, own) = if self.reads == 2 { (&y[s * T * d..][..T * d], 0) } else { (&y[..T * d], 6 * s) }; g[..d].copy_from_slice(&t[own * d..][..d]); g[d..2 * d].copy_from_slice(&t[(6 - own) * d..][..d]); let m = &mut g[2 * d..3 * d]; m.fill(0.0);
            for i in 0..12 { let k = if self.reads == 1 { i / 6 } else if i < 6 { s } else { 1 - s }; if f.num[k][i % 6][0] > 0.0 { add(m, &t[i * d..][..d]) } } for a in m { *a /= 6.0 }
            self.v1.go(&mut u, &g, 3 * d, 1); relu(&mut u[..d]); self.v2.go(&mut one, &u, d, 1); v[s] = one[0]; self.q.go(&mut q[s * d..][..d], &g, 3 * d, 1);
            for i in 0..6 { let o = &mut sw[(6 * s + i) * (d + 1)..][..d + 1]; self.sw.go(&mut o[..d], &t[(own + i) * d..], d, 1); self.sb.go(&mut one, &t[(own + i) * d..], d, 1); o[d] = one[0]; if let Some(w) = &self.two { add(o, &w.ps_b); mul(o, &w.ps, &met[s][i]) } }
        }
        (if self.reads == 1 { v[0] } else { (v[0] - v[1]) / 2.0 }, on)
    }
    /// `z`: queries, keys and values by token; the answers into `y`.
    fn attend(&self, z: &[f32], y: &mut [f32]) {
        let d = self.d; let k = d / self.heads; let kp = k.div_ceil(16) * 16; let scale = 1.0 / (k as f32).sqrt(); let mut keys = [0f32; HM * 16]; let mut vals = [0f32; HM * T]; let mut out = [0f32; T * HM];
        for s in 0..self.reads { let z = &z[s * T * 3 * d..][..T * 3 * d]; for h in 0..self.heads {
            for t in 0..T { let r = &z[t * 3 * d..][..3 * d]; for (j, a) in r[d + h * k..][..k].iter().enumerate() { keys[j * 16 + t] = a * scale } for (j, a) in r[2 * d + h * k..][..k].iter().enumerate() { vals[(j / 16 * T + t) * 16 + j % 16] = *a } }
            let mut w = [0f32; T * 16]; kernel(&mut w, 16, &z[h * k..], 3 * d, T, &keys[..k * 16], k); for r in w.chunks_exact_mut(16) { softmax(r) }
            out[..T * kp].fill(0.0); kernel(&mut out, kp, &w, 16, T, &vals[..kp * T], T); for t in 0..T { y[(s * T + t) * d + h * k..][..k].copy_from_slice(&out[t * kp..][..k]) }
        } }
    }
}
