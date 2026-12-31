//! The large network, run by hand (`train/model.py`, `Big`): ten tokens (each side's four Pokémon and its field),
//! attention with a bias from what each can do to each, one pass for both points of view.
use crate::enc::*;
use crate::net::Mat;

/// A weight matrix cut into strips of 32 outputs, so that all tokens go through it at once.
pub struct Pack { pub i: usize, pub o: usize, w: Vec<f32>, pub b: Vec<f32>, t: Vec<Row>, e: Option<Eight> }
/// A row of a tile of 16-bit weights: two inputs' weights for each of sixteen outputs.
#[derive(Copy, Clone)]
#[repr(C, align(64))]
struct Row([u16; 32]);
#[inline(always)]
fn half(x: f32) -> u16 { let b = x.to_bits(); ((b + 0x7fff + (b >> 16 & 1)) >> 16) as u16 }

/// Matrix tiles (AMX, 16-bit floats), where the processor has them: about fifteen times the speed of plain AVX-512.
/// $SAL_NOTILES turns them off.
pub fn tiles() -> bool {
    static T: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *T.get_or_init(|| {
        if std::env::var("SAL_NOTILES").is_ok() { return false; }
        #[cfg(all(target_arch = "x86_64", target_os = "linux"))]
        unsafe {
            let c = std::arch::x86_64::__cpuid_count(7, 0);
            if c.edx >> 22 & 1 == 0 || c.edx >> 24 & 1 == 0 { return false; }
            // the kernel hands out the tile registers on request (arch_prctl, ARCH_REQ_XCOMP_PERM, XTILEDATA)
            let r: i64; std::arch::asm!("syscall", inlateout("rax") 158i64 => r, in("rdi") 0x1023i64, in("rsi") 18i64, out("rcx") _, out("r11") _);
            return r == 0;
        }
        #[allow(unreachable_code)]
        false
    })
}
#[repr(C, align(64))]
struct Shape { pal: u8, start: u8, r: [u8; 14], colsb: [u16; 16], rows: [u8; 16] }
thread_local! { static ROWS: std::cell::Cell<usize> = const { std::cell::Cell::new(0) }; static HALF: std::cell::RefCell<Vec<Row>> = const { std::cell::RefCell::new(vec![]) }; }
impl Pack {
    pub fn new(m: &Mat, b: Vec<f32>) -> Pack {
        assert!(m.o % 32 == 0 && (b.is_empty() || b.len() == m.o), "width {} is not a multiple of 32", m.o);
        let mut w = vec![0.0; m.i * m.o];
        for p in 0..m.o / 32 { for j in 0..m.i { let at = (p * m.i + j) * 32; w[at..at + 32].copy_from_slice(&m.w[j * m.o + p * 32..j * m.o + p * 32 + 32]) } }
        let e = if eight() && m.i % 64 == 0 && m.o % 64 == 0 { Some(Eight::new(m)) } else { None };
        let mut t = vec![];
        if e.is_none() && tiles() && m.i % 32 == 0 && m.o % 64 == 0 {
            // groups of 64 outputs, 32 inputs at a time, four tiles of sixteen outputs
            for g in 0..m.o / 64 { for k in 0..m.i / 32 { for q in 0..4 { for j in 0..16 { let mut r = [0u16; 32]; for a in 0..16 { let o = g * 64 + q * 16 + a; let i = k * 32 + j * 2; r[a * 2] = half(m.w[i * m.o + o]); r[a * 2 + 1] = half(m.w[(i + 1) * m.o + o]); } t.push(Row(r)); } } } }
        }
        Pack { i: m.i, o: m.o, w, b, t, e }
    }
    #[cfg(target_arch = "x86_64")]
    unsafe fn amx(&self, n: usize, x: &[f32], out: &mut [f32]) {
        use std::arch::asm;
        HALF.with(|h| {
            let mut h = h.borrow_mut(); let rows = n * self.i / 32; if h.len() < rows { h.resize(rows, Row([0; 32])) }
            for (r, c) in h.iter_mut().zip(x[..n * self.i].chunks_exact(32)) { for q in 0..32 { r.0[q] = half(c[q]) } }
            let mut t = 0;
            while t < n {
                // sixteen rows a tile; the weights of a group of outputs stay close by for the next sixteen
                let m = (n - t).min(16);
                if ROWS.get() != m {
                    let mut c = Shape { pal: 1, start: 0, r: [0; 14], colsb: [0; 16], rows: [0; 16] };
                    for i in 0..6 { c.colsb[i] = 64; c.rows[i] = if i < 5 { m as u8 } else { 16 } }
                    asm!("ldtilecfg [{}]", in(reg) &c, options(nostack)); ROWS.set(m);
                }
                for g in 0..self.o / 64 {
                    asm!("tileloadd tmm0, [{o} + {so}]", "tileloadd tmm1, [{o} + {so} + 64]", "tileloadd tmm2, [{o} + {so} + 128]", "tileloadd tmm3, [{o} + {so} + 192]",
                        "2:", "tileloadd tmm4, [{a} + {sa}]",
                        "tileloadd tmm5, [{b} + {s}]", "tdpbf16ps tmm0, tmm4, tmm5", "tileloadd tmm5, [{b} + {s} + 1024]", "tdpbf16ps tmm1, tmm4, tmm5",
                        "tileloadd tmm5, [{b} + {s} + 2048]", "tdpbf16ps tmm2, tmm4, tmm5", "tileloadd tmm5, [{b} + {s} + 3072]", "tdpbf16ps tmm3, tmm4, tmm5",
                        "add {a}, 64", "add {b}, 4096", "dec {k}", "jnz 2b",
                        "tilestored [{o} + {so}], tmm0", "tilestored [{o} + {so} + 64], tmm1", "tilestored [{o} + {so} + 128], tmm2", "tilestored [{o} + {so} + 192], tmm3",
                        o = in(reg) out.as_mut_ptr().add(t * self.o + g * 64), so = in(reg) self.o * 4, a = inout(reg) h.as_ptr().add(t * self.i / 32) => _, sa = in(reg) self.i * 2, b = inout(reg) self.t.as_ptr().add(g * (self.i / 32) * 64) => _, s = in(reg) 64usize, k = inout(reg) self.i / 32 => _,
                        out("tmm0") _, out("tmm1") _, out("tmm2") _, out("tmm3") _, out("tmm4") _, out("tmm5") _, options(nostack));
                }
                t += m;
            }
        })
    }
    /// out = x·W + b for `n` rows.
    pub fn run(&self, n: usize, x: &[f32], out: &mut [f32]) {
        assert!(x.len() >= n * self.i && out.len() >= n * self.o);
        #[cfg(target_arch = "x86_64")]
        if let Some(e) = &self.e { return unsafe { e.run(self, n, x, out) }; }
        for t in 0..n { if self.b.is_empty() { out[t * self.o..(t + 1) * self.o].fill(0.0) } else { out[t * self.o..(t + 1) * self.o].copy_from_slice(&self.b) } }
        #[cfg(target_arch = "x86_64")]
        if !self.t.is_empty() { return unsafe { self.amx(n, x, out) }; }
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

/// 8-bit weights: each output's weights share a scale, each row of inputs gets its own as it comes. The sums are whole
/// numbers; four inputs' products go into one 32-bit sum (VPDPBUSD: inputs without a sign,
/// weights with one). For these small matrices that is faster than the tiles, with 16-bit floats or with bytes.
struct Eight { w: Vec<Row>, scale: Vec<f32>, sum: Vec<i32> }
thread_local! { /// Whether networks loaded from here on get 8-bit weights (the player's `w8=1`; $SAL_EIGHT for the tools).
pub static EIGHT: std::cell::Cell<bool> = std::cell::Cell::new(std::env::var("SAL_EIGHT").map_or(false, |x| x != "0")); }
/// 8-bit weights are wanted, and the processor can do them.
pub fn eight() -> bool {
    #[cfg(target_arch = "x86_64")]
    return EIGHT.get() && std::is_x86_feature_detected!("avx512vnni") && std::is_x86_feature_detected!("avx512bw");
    #[allow(unreachable_code)]
    false
}
#[derive(Clone, Copy)]
#[repr(C, align(64))]
struct Sums([i32; 16]);
thread_local! { static BYTES: std::cell::RefCell<(Vec<Row>, Vec<Sums>, Vec<(f32, bool)>)> = const { std::cell::RefCell::new((vec![], vec![], vec![])) }; }
impl Eight {
    fn new(m: &Mat) -> Eight {
        let scale: Vec<f32> = (0..m.o).map(|o| ((0..m.i).map(|i| m.w[i * m.o + o].abs()).fold(0.0, f32::max) / 127.0).max(1e-12)).collect();
        let q = |i: usize, o: usize| (m.w[i * m.o + o] / scale[o]).round() as i8;
        let sum = (0..m.o).map(|o| (0..m.i).map(|i| q(i, o) as i32).sum()).collect();
        // one line of cache: four inputs' weights for each of sixteen outputs
        let line = |i: usize, o: usize| { let mut r = [0u16; 32]; for a in 0..16 { for h in 0..2 { r[a * 2 + h] = u16::from_le_bytes([q(i + h * 2, o + a) as u8, q(i + h * 2 + 1, o + a) as u8]) } } Row(r) };
        let mut w = Vec::with_capacity(m.i * m.o / 64);
        for g in 0..m.o / 32 { for j in 0..m.i / 4 { for t in 0..2 { w.push(line(j * 4, g * 32 + t * 16)) } } }
        Eight { w, scale, sum }
    }
    #[cfg(target_arch = "x86_64")]
    #[target_feature(enable = "avx512f,avx512bw,avx512vnni")]
    unsafe fn run(&self, p: &Pack, n: usize, x: &[f32], out: &mut [f32]) {
        use std::arch::x86_64::*;
        let (i, o) = (p.i, p.o);
        BYTES.with(|r| {
            let mut r = r.borrow_mut(); let (h, s, c) = &mut *r;
            if h.len() < n * i / 64 { h.resize(n * i / 64, Row([0; 32])) } if s.len() < n * o / 16 { s.resize(n * o / 16, Sums([0; 16])) } c.clear();
            for t in 0..n {
                let x = x.as_ptr().add(t * i); let (mut lo, mut hi) = (_mm512_setzero_ps(), _mm512_setzero_ps());
                for k in 0..i / 16 { let v = _mm512_loadu_ps(x.add(k * 16)); lo = _mm512_min_ps(lo, v); hi = _mm512_max_ps(hi, v); }
                let (lo, hi) = (_mm512_reduce_min_ps(lo), _mm512_reduce_max_ps(hi));
                // after a ReLU nothing is negative: all 255 steps go up
                let signed = lo < 0.0; let (m, z) = if signed { (hi.max(-lo) / 127.0, 128) } else { (hi / 255.0, 0) }; let m = m.max(1e-12);
                let (k1, z) = (_mm512_set1_ps(1.0 / m), _mm512_set1_epi32(z)); let to = (h.as_mut_ptr() as *mut u8).add(t * i);
                for k in 0..i / 16 { _mm_storeu_si128(to.add(k * 16) as *mut __m128i, _mm512_cvtusepi32_epi8(_mm512_add_epi32(_mm512_cvtps_epi32(_mm512_mul_ps(_mm512_loadu_ps(x.add(k * 16)), k1)), z))) }
                c.push((m, signed));
            }
            let (hp, sp) = (h.as_ptr() as *const u8, s.as_mut_ptr() as *mut i32);
            let mut t = 0;
            while t < n {
                let k = (n - t).min(12); let (x, s) = (hp.add(t * i), sp.add(t * o));
                match k { 1 => self.vnni::<1>(i, o, x, s), 2 => self.vnni::<2>(i, o, x, s), 3 => self.vnni::<3>(i, o, x, s), 4 => self.vnni::<4>(i, o, x, s), 5 => self.vnni::<5>(i, o, x, s), 6 => self.vnni::<6>(i, o, x, s),
                    7 => self.vnni::<7>(i, o, x, s), 8 => self.vnni::<8>(i, o, x, s), 9 => self.vnni::<9>(i, o, x, s), 10 => self.vnni::<10>(i, o, x, s), 11 => self.vnni::<11>(i, o, x, s), _ => self.vnni::<12>(i, o, x, s) }
                t += k;
            }
            for t in 0..n {
                let (m, signed) = c[t]; let m = _mm512_set1_ps(m);
                for a in (0..o).step_by(16) {
                    let mut v = _mm512_loadu_si512(sp.add(t * o + a) as *const _);
                    if signed { v = _mm512_sub_epi32(v, _mm512_slli_epi32::<7>(_mm512_loadu_si512(self.sum.as_ptr().add(a) as *const _))) }
                    let b = if p.b.is_empty() { _mm512_setzero_ps() } else { _mm512_loadu_ps(p.b.as_ptr().add(a)) };
                    _mm512_storeu_ps(out.as_mut_ptr().add(t * o + a), _mm512_fmadd_ps(_mm512_cvtepi32_ps(v), _mm512_mul_ps(m, _mm512_loadu_ps(self.scale.as_ptr().add(a))), b));
                }
            }
        })
    }
    #[cfg(target_arch = "x86_64")]
    #[target_feature(enable = "avx512f,avx512bw,avx512vnni")]
    #[inline]
    unsafe fn vnni<const N: usize>(&self, i: usize, o: usize, x: *const u8, s: *mut i32) {
        use std::arch::x86_64::*;
        for g in 0..o / 32 {
            let mut a = [[_mm512_setzero_si512(); 2]; N]; let mut w = self.w.as_ptr().add(g * i / 2) as *const __m512i;
            for j in 0..i / 4 {
                let (w0, w1) = (_mm512_load_si512(w), _mm512_load_si512(w.add(1)));
                for t in 0..N { let v = _mm512_set1_epi32((x.add(t * i + j * 4) as *const i32).read_unaligned()); a[t][0] = _mm512_dpbusd_epi32(a[t][0], v, w0); a[t][1] = _mm512_dpbusd_epi32(a[t][1], v, w1); }
                w = w.add(2);
            }
            for t in 0..N { for q in 0..2 { _mm512_storeu_si512(s.add(t * o + g * 32 + q * 16) as *mut _, a[t][q]) } }
        }
    }
}

pub struct Norm { pub w: Vec<f32>, pub b: Vec<f32> }
#[inline(always)]
fn fold(s: [f32; 16]) -> f32 { let mut a = [0f32; 8]; for i in 0..8 { a[i] = s[i] + s[i + 8] } let mut b = [0f32; 4]; for i in 0..4 { b[i] = a[i] + a[i + 4] } (b[0] + b[2]) + (b[1] + b[3]) }
#[inline(always)]
fn norm(w: &[f32], b: &[f32], n: usize, x: &[f32], out: &mut [f32]) {
    let d = w.len();
    for t in 0..n {
        let x = &x[t * d..(t + 1) * d];
        let mut s = [0f32; 16]; for c in x.chunks_exact(16) { for q in 0..16 { s[q] += c[q] } }
        let m = fold(s) / d as f32;
        let mut s = [0f32; 16]; for c in x.chunks_exact(16) { for q in 0..16 { let y = c[q] - m; s[q] += y * y } }
        let k = 1.0 / (fold(s) / d as f32 + 1e-5).sqrt();
        for (((o, x), w), b) in out[t * d..(t + 1) * d].iter_mut().zip(x).zip(w).zip(b) { *o = (x - m) * k * w + b }
    }
}
/// One position's attention in one layer: `q` holds each token's queries, keys and values (d each), `bias[head · n + to][from]`.
/// a * b + c. WebAssembly has no fused multiply-add: `mul_add` there is a slow library call for every number.
#[inline(always)]
fn fused(a: f32, b: f32, c: f32) -> f32 { if cfg!(target_arch = "wasm32") { c + a * b } else { a.mul_add(b, c) } }
#[inline(always)]
fn attend(n: usize, d: usize, hd: usize, q: &[f32], bias: &[[f32; 16]], out: &mut [f32]) {
    const W: usize = 32;
    let sc = 1.0 / (W as f32).sqrt();
    let part = |x: &[f32], at: usize| -> [f32; W] { x[at..at + W].try_into().unwrap() };
    let mut kt = [[0f32; 16]; W]; // keys of one head, by number and token
    for h in 0..hd {
        let mut vs = [[0f32; W]; 16];
        for j in 0..n { let k = part(q, j * 3 * d + d + h * W); for c in 0..W { kt[c][j] = k[c] * sc } vs[j] = part(q, j * 3 * d + 2 * d + h * W); }
        for i in 0..n {
            let qi = part(q, i * 3 * d + h * W);
            let mut p = [0f32; 16];
            // four sums at once, since each addition waits for the one before
            let mut a = [[0f32; 16]; 4];
            for c in 0..W / 4 { for u in 0..4 { let (r, v) = (&kt[c * 4 + u], qi[c * 4 + u]); for j in 0..16 { a[u][j] = fused(v, r[j], a[u][j]) } } }
            for j in 0..16 { p[j] = (a[0][j] + a[1][j]) + (a[2][j] + a[3][j]) }
            for j in 0..n { p[j] += bias[h * n + i][j] }
            for j in n..16 { p[j] = -1e9 }
            let mut m = p[0]; for j in 1..n { if p[j] > m { m = p[j] } }
            exps(&mut p, m);
            for j in n..16 { p[j] = 0.0 }
            let t = 1.0 / fold(p);
            let mut o = [0f32; W];
            for j in 0..n { let c = p[j] * t; for q in 0..W { o[q] = fused(c, vs[j][q], o[q]) } }
            out[i * d + h * W..i * d + h * W + W].copy_from_slice(&o);
        }
    }
}
macro_rules! wide { ($name:ident, $inner:ident, ($($a:ident: $t:ty),*)) => {
    fn $name($($a: $t),*) {
        #[cfg(target_arch = "x86_64")]
        {
            #[target_feature(enable = "avx512f")]
            unsafe fn w5($($a: $t),*) { $inner($($a),*) }
            #[target_feature(enable = "avx2,fma")]
            unsafe fn w2($($a: $t),*) { $inner($($a),*) }
            if std::is_x86_feature_detected!("avx512f") { return unsafe { w5($($a),*) }; }
            if std::is_x86_feature_detected!("avx2") && std::is_x86_feature_detected!("fma") { return unsafe { w2($($a),*) }; }
        }
        $inner($($a),*)
    }
} }
wide!(norm_w, norm, (w: &[f32], b: &[f32], n: usize, x: &[f32], out: &mut [f32]));
wide!(attend_2, attend, (n: usize, d: usize, hd: usize, q: &[f32], bias: &[[f32; 16]], out: &mut [f32]));
fn attend_w(n: usize, d: usize, hd: usize, q: &[f32], bias: &[[f32; 16]], out: &mut [f32]) {
    assert!(n <= 16 && q.len() >= n * 3 * d && bias.len() >= n * hd && out.len() >= n * d);
    #[cfg(target_arch = "x86_64")]
    if std::is_x86_feature_detected!("avx512f") { return unsafe { attend512(n, d, hd, q, bias, out) }; }
    attend_2(n, d, hd, q, bias, out)
}
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx512f")]
unsafe fn attend512(n: usize, d: usize, hd: usize, q: &[f32], bias: &[[f32; 16]], out: &mut [f32]) {
    use std::arch::x86_64::*;
    const W: usize = 32;
    let sc = _mm512_set1_ps(1.0 / (W as f32).sqrt());
    let mask: __mmask16 = ((1u32 << n) - 1) as u16;
    let qp = q.as_ptr();
    for h in 0..hd {
        for i in 0..n {
            let a = qp.add(i * 3 * d + h * W); let (q0, q1) = (_mm512_loadu_ps(a), _mm512_loadu_ps(a.add(16)));
            let mut r = [_mm512_setzero_ps(); 16];
            for j in 0..n { let k = qp.add(j * 3 * d + d + h * W); r[j] = _mm512_fmadd_ps(q1, _mm512_loadu_ps(k.add(16)), _mm512_mul_ps(q0, _mm512_loadu_ps(k))); }
            let p = sum16(&r);
            let p = _mm512_fmadd_ps(p, sc, _mm512_loadu_ps(bias.as_ptr().add(h * n + i) as *const f32));
            let m = _mm512_mask_reduce_max_ps(mask, p);
            let e = exp512(_mm512_sub_ps(p, _mm512_set1_ps(m)));
            let e = _mm512_maskz_mov_ps(mask, e);
            let e = _mm512_mul_ps(e, _mm512_set1_ps(1.0 / _mm512_reduce_add_ps(e)));
            let mut c = [0f32; 16]; _mm512_storeu_ps(c.as_mut_ptr(), e);
            let (mut o0, mut o1) = (_mm512_setzero_ps(), _mm512_setzero_ps());
            for j in 0..n { let v = qp.add(j * 3 * d + 2 * d + h * W); let c = _mm512_set1_ps(c[j]); o0 = _mm512_fmadd_ps(c, _mm512_loadu_ps(v), o0); o1 = _mm512_fmadd_ps(c, _mm512_loadu_ps(v.add(16)), o1); }
            let o = out.as_mut_ptr().add(i * d + h * W); _mm512_storeu_ps(o, o0); _mm512_storeu_ps(o.add(16), o1);
        }
    }
}
/// The sums of sixteen vectors, as one vector.
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx512f")]
#[inline]
unsafe fn sum16(r: &[std::arch::x86_64::__m512; 16]) -> std::arch::x86_64::__m512 {
    use std::arch::x86_64::*;
    let mut a = [_mm512_setzero_ps(); 8]; for i in 0..8 { a[i] = _mm512_add_ps(_mm512_unpacklo_ps(r[2 * i], r[2 * i + 1]), _mm512_unpackhi_ps(r[2 * i], r[2 * i + 1])) }
    let mut b = [_mm512_setzero_ps(); 4]; for i in 0..4 { let (x, y) = (_mm512_castps_pd(a[2 * i]), _mm512_castps_pd(a[2 * i + 1])); b[i] = _mm512_add_ps(_mm512_castpd_ps(_mm512_unpacklo_pd(x, y)), _mm512_castpd_ps(_mm512_unpackhi_pd(x, y))) }
    let c0 = _mm512_add_ps(_mm512_shuffle_f32x4(b[0], b[1], 0x88), _mm512_shuffle_f32x4(b[0], b[1], 0xdd));
    let c1 = _mm512_add_ps(_mm512_shuffle_f32x4(b[2], b[3], 0x88), _mm512_shuffle_f32x4(b[2], b[3], 0xdd));
    _mm512_add_ps(_mm512_shuffle_f32x4(c0, c1, 0x88), _mm512_shuffle_f32x4(c0, c1, 0xdd))
}
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx512f")]
#[inline]
unsafe fn exp512(x: std::arch::x86_64::__m512) -> std::arch::x86_64::__m512 {
    use std::arch::x86_64::*;
    let s = |v: f32| _mm512_set1_ps(v);
    let x = _mm512_mul_ps(_mm512_max_ps(x, s(-60.0)), s(std::f32::consts::LOG2_E));
    let i = _mm512_roundscale_ps::<0x09>(x); let f = _mm512_mul_ps(_mm512_sub_ps(x, i), s(std::f32::consts::LN_2));
    let mut e = _mm512_fmadd_ps(f, s(1.06 / 720.0), s(1.0 / 120.0));
    for c in [1.0 / 24.0, 1.0 / 6.0, 0.5, 1.0, 1.0] { e = _mm512_fmadd_ps(e, f, s(c)) }
    _mm512_scalef_ps(e, i)
}

impl Norm { fn run(&self, n: usize, x: &[f32], out: &mut [f32]) { norm_w(&self.w, &self.b, n, x, out) } }

pub struct Layer { pub n1: Norm, pub n2: Norm, pub qkv: Pack, pub out: Pack, pub f1: Pack, pub f2: Pack }
pub struct Big {
    pub d: usize, pub hd: usize, pub layers: Vec<Layer>, pub nf: Norm,
    /// Attention biases: per kind of pair, by layer and head; and from the pair's seven facts.
    pub rel: Vec<[f32; 48]>, pub edge: Vec<[f32; 48]>,
    pub fld: Mat, pub fldb: Vec<f32>,
    pub v1: Pack, pub val: Vec<f32>,
}
fn kind(i: usize, j: usize) -> usize {
    if i == j { return 6; }
    let same = i / 5 == j / 5;
    match (i % 5 == 4, j % 5 == 4) { (false, false) => 1 - same as usize, (false, true) => 3 - same as usize, (true, false) => 5 - same as usize, _ => 3 }
}
const MOST: usize = 64;
/// Numbers that start on a cache line.
#[derive(Copy, Clone)]
#[repr(C, align(64))]
struct Line([f32; 16]);
fn flat(v: &mut Vec<Line>) -> &mut [f32] { unsafe { std::slice::from_raw_parts_mut(v.as_mut_ptr() as *mut f32, v.len() * 16) } }
thread_local! { static ROOM: std::cell::RefCell<Vec<Vec<Line>>> = const { std::cell::RefCell::new(vec![]) }; }

impl Big {
    /// Runs several positions' tokens in place, together: a weight fetched once serves them all. `x`: ten tokens each.
    pub fn run(&self, x: &mut [&mut [f32]], snaps: &[&Snap]) {
        let d = self.d; let hd = self.hd; let nl = self.layers.len(); let lh = nl * hd;
        assert!(lh <= 48 && d / hd == 32);
        // batches of at most `MOST` tokens
        let live: Vec<Vec<usize>> = snaps.iter().map(|s| (0..10).filter(|&i| i % 5 == 4 || s.at[i / 5][i % 5] != EMPTY).collect()).collect();
        let mut from = 0;
        ROOM.with(|r| {
            let mut r = r.borrow_mut(); let ff = self.layers[0].f1.o;
            if r.len() < 5 { *r = vec![vec![]; 5] }
            for (v, k) in r.iter_mut().zip([d, d, 3 * d, d, ff].map(|x| x * MOST / 16)) { if v.len() < k { v.resize(k, Line([0.0; 16])) } }
            let [z, y, q, a, f] = &mut r[..] else { unreachable!() }; let (z, y, q, a, f) = (flat(z), flat(y), flat(q), flat(a), flat(f));
            while from < x.len() {
                let mut to = from; let mut n = 0; let mut start = vec![];
                while to < x.len() && n + live[to].len() <= MOST { start.push(n); n += live[to].len(); to += 1; }
                let mut bias: Vec<Vec<[f32; 16]>> = Vec::with_capacity(to - from);
                for p in from..to {
                    let o = start[p - from]; let l = &live[p];
                    for (k, &i) in l.iter().enumerate() { z[(o + k) * d..(o + k + 1) * d].copy_from_slice(&x[p][i * d..(i + 1) * d]) }
                    let m = l.len(); let mut b = vec![[0f32; 16]; lh * m];
                    for (ka, &i) in l.iter().enumerate() { for (kb, &j) in l.iter().enumerate() {
                        let kd = kind(i, j); let mut e = self.rel[kd];
                        if kd == 1 { let v = &snaps[p].dynf[i / 5][i % 5][REL + j % 5 * 7..REL + j % 5 * 7 + 7]; for (q, c) in v.iter().enumerate() { let w = &self.edge[q]; for h in 0..48 { e[h] += c * w[h] } } }
                        for h in 0..lh { b[h * m + ka][kb] = e[h] }
                    } }
                    bias.push(b);
                }
                for (l, t) in self.layers.iter().enumerate() {
                    t.n1.run(n, z, y);
                    t.qkv.run(n, y, q);
                    for p in from..to { let o = start[p - from]; let m = live[p].len(); attend_w(m, d, hd, &q[o * 3 * d..], &bias[p - from][l * hd * m..], &mut a[o * d..]) }
                    t.out.run(n, a, y);
                    for (a, b) in z[..n * d].iter_mut().zip(&y[..n * d]) { *a += b }
                    t.n2.run(n, z, y);
                    t.f1.run(n, y, f);
                    for v in f[..n * ff].iter_mut() { *v = v.max(0.0) }
                    t.f2.run(n, f, y);
                    for (a, b) in z[..n * d].iter_mut().zip(&y[..n * d]) { *a += b }
                }
                self.nf.run(n, z, y);
                for p in from..to { let o = start[p - from]; x[p].fill(0.0); for (k, &i) in live[p].iter().enumerate() { x[p][i * d..(i + 1) * d].copy_from_slice(&y[(o + k) * d..(o + k + 1) * d]) } }
                from = to;
            }
        })
    }
    /// Side 0's win chance as a logit.
    pub fn logit(&self, x: &[f32]) -> f32 { self.logits(&[x])[0] }
    pub fn logits(&self, xs: &[&[f32]]) -> Vec<f32> {
        let d = self.d; let k = self.v1.o; let r = xs.len() * 2;
        let mut s = vec![Line([0.0; 16]); r * 4 * d / 16 + r * k / 16]; let (s, h) = flat(&mut s).split_at_mut(r * 4 * d);
        for (x, s) in xs.iter().zip(s.chunks_exact_mut(8 * d)) {
            // each side's field and the sum of its Pokémon: ours then theirs, and the other way round
            let (a, b) = s.split_at_mut(4 * d);
            for t in 0..2 {
                let o = &mut a[t * 2 * d..(t + 1) * 2 * d];
                o[..d].copy_from_slice(&x[(t * 5 + 4) * d..(t * 5 + 5) * d]);
                for i in 0..4 { for (a, b) in o[d..].iter_mut().zip(&x[(t * 5 + i) * d..(t * 5 + i + 1) * d]) { *a += b } }
            }
            b[..2 * d].copy_from_slice(&a[2 * d..]); b[2 * d..].copy_from_slice(&a[..2 * d]);
        }
        self.v1.run(r, s, h);
        h.chunks_exact(2 * k).map(|h| { let mut v = [0f32; 2]; for t in 0..2 { let mut z = [0f32; 16]; for (a, w) in h[t * k..(t + 1) * k].chunks_exact(16).zip(self.val.chunks_exact(16)) { for q in 0..16 { z[q] += a[q].max(0.0) * w[q] } } v[t] = fold(z) } (v[0] - v[1]) * 0.5 }).collect()
    }
}
/// e^(p - m) for sixteen numbers no greater than m, good to about 1e-7 of the largest.
#[inline(always)]
fn exps(p: &mut [f32; 16], m: f32) {
    for v in p.iter_mut() {
        let x = *v - m; let x = (if x < -60.0 { -60.0 } else { x }) * std::f32::consts::LOG2_E;
        let i = x.floor(); let f = (x - i) * std::f32::consts::LN_2;
        let e = 1.0 + f * (1.0 + f * (0.5 + f * (1.0 / 6.0 + f * (1.0 / 24.0 + f * (1.0 / 120.0 + f / 720.0 * 1.06)))));
        *v = e * f32::from_bits(((unsafe { i.to_int_unchecked::<i32>() } + 127) << 23) as u32);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    /// 8-bit sums agree with the exact product of the rounded numbers' values, for signed and unsigned rows and any number of rows.
    #[test]
    fn eight_bits_are_close() {
        EIGHT.set(true); if !eight() { return; }
        for (i, o) in [(64, 64), (128, 384), (256, 128)] { for n in [1, 5, 12, 13, 16, 17, 60] {
            let mut r = 12345u32; let mut f = || { r = r.wrapping_mul(1664525).wrapping_add(1013904223); (r >> 8) as f32 / 8388608.0 - 1.0 };
            let m = Mat { i, o, w: (0..i * o).map(|_| f() * 0.2).collect() }; let b: Vec<f32> = (0..o).map(|_| f()).collect();
            let x: Vec<f32> = (0..n * i).map(|k| { let v = f() * (1.0 + (k / i) as f32); if k / i % 2 == 1 { v.max(0.0) } else { v } }).collect();
            let p = Pack::new(&m, b.clone()); assert!(p.e.is_some()); let mut y = vec![0f32; n * o]; p.run(n, &x, &mut y);
            for t in 0..n { let big = x[t * i..(t + 1) * i].iter().fold(0f32, |a, b| a.max(b.abs())); for q in 0..o {
                let want: f32 = b[q] + (0..i).map(|j| x[t * i + j] * m.w[j * o + q]).sum::<f32>();
                // half a step of each input and weight at the worst, much less by chance
                assert!((y[t * o + q] - want).abs() < 6.0 * big * 0.2 * (i as f32).sqrt() / 127.0, "{i} {o} {n}: {} {want}", y[t * o + q]);
            } }
        } }
    }
}
