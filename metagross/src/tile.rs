//! Linear layers for many rows at once on the processor's matrix tiles (AMX with 16-bit floats), where it has them.
//! One instruction multiplies sixteen rows of 32 inputs into sixteen outputs, so a batch of positions costs a fraction of
//! what the same sums cost with ordinary vector instructions. `$MG_NOTILES` turns this off; `net.rs` then uses its plain code,
//! and the two are checked against each other in the tests.
use std::arch::asm;
use std::sync::OnceLock;

/// Whether this processor and kernel let us use the tiles.
pub fn have() -> bool {
    static H: OnceLock<bool> = OnceLock::new();
    *H.get_or_init(|| {
        if std::env::var("MG_NOTILES").is_ok() { return false; }
        #[cfg(all(target_arch = "x86_64", target_os = "linux"))]
        #[allow(unused_unsafe)]
        unsafe {
            let c = std::arch::x86_64::__cpuid_count(7, 0);
            // tiles (bit 24) and the 16-bit float product on them (bit 22)
            if c.edx >> 24 & 1 == 0 || c.edx >> 22 & 1 == 0 { return false; }
            // the kernel hands out the tile state on request: arch_prctl(ARCH_REQ_XCOMP_PERM, XFEATURE_XTILEDATA)
            let r: i64;
            asm!("syscall", inlateout("rax") 158i64 => r, in("rdi") 0x1023i64, in("rsi") 18i64, out("rcx") _, out("r11") _);
            return r == 0;
        }
        #[allow(unreachable_code)]
        false
    })
}

#[repr(C, align(64))]
struct Cfg([u8; 64]);
/// Our shape of the tiles: every tile sixteen rows of 64 bytes.
fn ours() -> Cfg { let mut c = Cfg([0; 64]); c.0[0] = 1; for t in 0..8 { c.0[16 + 2 * t] = 64; c.0[48 + t] = 16; } c }

/// A number as a 16-bit float (the upper half of its 32 bits, rounded to nearest, ties to even).
#[inline]
pub fn half(x: f32) -> u16 { let b = x.to_bits(); ((b + 0x7fff + (b >> 16 & 1)) >> 16) as u16 }
pub fn halves(x: &[f32], out: &mut [u16]) { for (o, v) in out.iter_mut().zip(x) { *o = half(*v) } }

/// Numbers laid out from the start of a cache line: a 64-byte read across two lines costs double.
#[derive(Clone, Copy)]
#[repr(C, align(64))]
struct Line<A: Copy>(A);
fn lined<A: Copy + Default, const K: usize>(v: &[A]) -> Vec<Line<[A; K]>> { v.chunks(K).map(|c| { let mut l = [A::default(); K]; l[..c.len()].copy_from_slice(c); Line(l) }).collect() }

/// out = b + x·W for rows of x. Inputs a multiple of 32, outputs of 16.
pub struct Mat { pub n: usize, pub m: usize, w: Vec<u16>, b: Vec<f32>, /** For `rows`: blocks of 32 outputs, in each the weights input by input. */ p: Vec<Line<[f32; 16]>> }

/// Whether `Mat::go` has a fast way here: tiles, or 512-bit instructions (`$MG_PLAIN` turns the latter off).
pub fn batches() -> bool { have() || wide() }
#[cfg(target_arch = "x86_64")]
fn wide() -> bool { static H: OnceLock<bool> = OnceLock::new(); *H.get_or_init(|| is_x86_feature_detected!("avx512f") && std::env::var("MG_PLAIN").is_err()) }
#[cfg(not(target_arch = "x86_64"))]
fn wide() -> bool { false }

/// R rows through one block of 32 outputs, all sums in registers: the weights are read once for R rows, and that reading is what limits the plain code.
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx512f")]
unsafe fn block<const R: usize>(x: *const f32, n: usize, w: *const f32, b: *const f32, out: *mut f32, m: usize) {
    use std::arch::x86_64::*;
    let (mut lo, mut hi) = ([_mm512_loadu_ps(b); R], [_mm512_loadu_ps(b.add(16)); R]);
    for i in 0..n {
        let (p, q) = (_mm512_loadu_ps(w.add(32 * i)), _mm512_loadu_ps(w.add(32 * i + 16)));
        for r in 0..R { let v = _mm512_set1_ps(*x.add(r * n + i)); lo[r] = _mm512_fmadd_ps(v, p, lo[r]); hi[r] = _mm512_fmadd_ps(v, q, hi[r]); }
    }
    for r in 0..R { _mm512_storeu_ps(out.add(r * m), lo[r]); _mm512_storeu_ps(out.add(r * m + 16), hi[r]); }
}

impl Mat {
    /// `rows` rows of `n` numbers in, `rows` of `m` out, by tiles (then `rows` is a multiple of 16 and `xh` is scratch) or 512-bit instructions.
    pub fn go(&self, rows: usize, x: &[f32], xh: &mut [u16], out: &mut [f32]) {
        if self.p.is_empty() { halves(&x[..rows * self.n], &mut xh[..rows * self.n]); return self.apply(rows, xh, out); }
        let (n, m) = (self.n, self.m);
        assert!(x.len() >= rows * n && out.len() >= rows * m);
        #[cfg(target_arch = "x86_64")]
        for c in (0..m).step_by(32) { for r0 in (0..rows).step_by(9) {
            // SAFETY: the lengths are checked above, `p` holds m/32 blocks of 32·n numbers, and `new` made it only where the instructions exist
            unsafe {
                let (a, w, b, o) = (x.as_ptr().add(r0 * n), (self.p.as_ptr() as *const f32).add(c * n), self.b.as_ptr().add(c), out.as_mut_ptr().add(r0 * m + c));
                match rows - r0 { 0 => {} 1 => block::<1>(a, n, w, b, o, m), 2 => block::<2>(a, n, w, b, o, m), 3 => block::<3>(a, n, w, b, o, m), 4 => block::<4>(a, n, w, b, o, m), 5 => block::<5>(a, n, w, b, o, m),
                    6 => block::<6>(a, n, w, b, o, m), 7 => block::<7>(a, n, w, b, o, m), 8 => block::<8>(a, n, w, b, o, m), _ => block::<9>(a, n, w, b, o, m) }
            }
        } }
    }
    /// `w` is stored [in][out] as in the network file.
    pub fn new(w: &[f32], b: &[f32], n: usize, m: usize) -> Mat {
        assert!(n % 32 == 0 && m % 16 == 0 && w.len() == n * m && b.len() == m);
        if !have() && wide() {
            assert!(m % 32 == 0);
            let mut p = vec![0f32; n * m];
            for c in (0..m).step_by(32) { for i in 0..n { p[c * n + 32 * i..c * n + 32 * i + 32].copy_from_slice(&w[i * m + c..i * m + c + 32]) } }
            return Mat { n, m, w: vec![], b: b.to_vec(), p: lined(&p) };
        }
        let ics = n / 32;
        let mut t = vec![0u16; (m / 16) * ics * 512];
        // a tile for a block of 16 outputs and 32 inputs: row k holds, for each output, the weights of inputs 2k and 2k+1
        for oc in 0..m / 16 { for ic in 0..ics { let at = (oc * ics + ic) * 512; for k in 0..16 { for j in 0..16 { for h in 0..2 {
            t[at + k * 32 + 2 * j + h] = half(w[(32 * ic + 2 * k + h) * m + 16 * oc + j]);
        } } } } }
        Mat { n, m, w: t, b: b.to_vec(), p: vec![] }
    }
    /// `rows` (a multiple of 16) rows of `n` 16-bit floats in `x`; `rows` rows of `m` numbers come out.
    pub fn apply(&self, rows: usize, x: &[u16], out: &mut [f32]) {
        let (n, m) = (self.n, self.m);
        assert!(rows % 16 == 0 && x.len() >= rows * n && out.len() >= rows * m);
        // other code in this process may keep its own shape of the tiles (the panel runs other engines beside us): ours is set for
        // the length of this call and whatever was there is put back
        let (mine, mut was) = (ours(), Cfg([0; 64]));
        unsafe { asm!("sttilecfg [{w}]", "ldtilecfg [{m}]", w = in(reg) &mut was, m = in(reg) &mine, options(nostack)); }
        let ics = n / 32;
        let mut tmp = [0f32; 256];
        for r0 in (0..rows).step_by(16) {
            for oc in 0..m / 16 {
                unsafe {
                    asm!("tilezero tmm0", options(nostack, nomem));
                    for ic in 0..ics {
                        let a = x.as_ptr().add(r0 * n + 32 * ic) as *const u8;
                        let b = self.w.as_ptr().add((oc * ics + ic) * 512) as *const u8;
                        asm!("tileloadd tmm1, [{a} + {sa}*1]", "tileloadd tmm2, [{b} + {sb}*1]", "tdpbf16ps tmm0, tmm1, tmm2",
                            a = in(reg) a, sa = in(reg) n * 2, b = in(reg) b, sb = in(reg) 64usize, options(nostack, readonly));
                    }
                    asm!("tilestored [{t} + {s}*1], tmm0", t = in(reg) tmp.as_mut_ptr(), s = in(reg) 64usize, options(nostack));
                }
                let bias = &self.b[16 * oc..16 * oc + 16];
                for r in 0..16 { let o = &mut out[(r0 + r) * m + 16 * oc..(r0 + r) * m + 16 * oc + 16]; for j in 0..16 { o[j] = tmp[r * 16 + j] + bias[j] } }
            }
        }
        unsafe { asm!("ldtilecfg [{w}]", w = in(reg) &was, options(nostack, readonly)); }
    }
}

/// The same product in 8-bit whole numbers, by 512-bit instructions or, for eight rows and more, by the tiles (the same numbers to the last bit): the weights rounded output by output, each row of inputs spread over 0-255 between its own
/// smallest and largest number. Four times as many products an instruction as with 32-bit floats. `$MG_NOBYTES` turns it off.
pub struct Bytes { n: usize, m: usize, w: Vec<Line<[i8; 64]>>, /** An output's weight step. */ s: Vec<f32>, /** The sum of an output's weights: what a row's smallest number adds. */ t: Vec<f32>, b: Vec<f32> }
pub fn bytes() -> bool {
    static H: OnceLock<bool> = OnceLock::new();
    *H.get_or_init(|| {
        #[cfg(target_arch = "x86_64")]
        { wide() && is_x86_feature_detected!("avx512bw") && is_x86_feature_detected!("avx512vnni") && std::env::var("MG_NOBYTES").is_err() }
        #[cfg(not(target_arch = "x86_64"))]
        { false }
    })
}
/// What becomes of a layer's sums: written, written with negatives as zero, or added to what is there.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Put { Set, Relu, Add }
#[cfg(target_arch = "x86_64")]
#[inline]
#[target_feature(enable = "avx512f")]
unsafe fn put(o: *mut f32, v: std::arch::x86_64::__m512, how: Put) {
    use std::arch::x86_64::*;
    _mm512_storeu_ps(o, match how { Put::Set => v, Put::Relu => _mm512_max_ps(v, _mm512_setzero_ps()), Put::Add => _mm512_add_ps(_mm512_loadu_ps(o), v) })
}
/// Whether the tiles have the 8-bit product (bit 25).
#[cfg(target_arch = "x86_64")]
#[allow(unused_unsafe)]
fn whole() -> bool { static H: OnceLock<bool> = OnceLock::new(); *H.get_or_init(|| have() && unsafe { std::arch::x86_64::__cpuid_count(7, 0) }.edx >> 25 & 1 == 1) }
impl Bytes {
    /// `w` is stored [in][out]; inputs a multiple of 16, outputs of 32.
    pub fn new(w: &[f32], b: &[f32], n: usize, m: usize) -> Bytes {
        assert!(n % 16 == 0 && m % 32 == 0 && w.len() == n * m && b.len() == m);
        let s: Vec<f32> = (0..m).map(|j| ((0..n).map(|i| w[i * m + j].abs()).fold(0.0, f32::max) / 127.0).max(1e-12)).collect();
        let q = |i: usize, j: usize| (w[i * m + j] / s[j]).round() as i8;
        let mut p = vec![0i8; n * m];
        for j in 0..m { for i in 0..n { p[j / 32 * 32 * n + i / 4 * 128 + j % 32 * 4 + i % 4] = q(i, j) } }
        let t = (0..m).map(|j| (0..n).map(|i| q(i, j) as f32 * s[j]).sum()).collect();
        Bytes { n, m, w: lined(&p), s, t, b: b.to_vec() }
    }
    /// `rows` rows of `n` numbers in, `rows` of `m` out. Only where `bytes()`.
    pub fn go(&self, rows: usize, x: &[f32], xq: &mut Vec<u8>, out: &mut [f32], how: Put) {
        let (n, m) = (self.n, self.m);
        assert!(bytes() && x.len() >= rows * n && out.len() >= rows * m);
        if xq.len() < rows * n { xq.resize(rows * n, 0) }
        #[cfg(target_arch = "x86_64")]
        // SAFETY: as below, and `whole()` says the tiles have the 8-bit product
        if rows >= 8 && n % 64 == 0 && whole() { return unsafe { self.tiles(rows, x, xq, out, how) }; }
        self.words(rows, x, xq, out, how)
    }
    /// `go` by the tiles; `xq` holds `rows * n`. Up to 32 rows by 32 outputs at a time, block of outputs by block, so that a block's weights stay in the nearest cache for all rows.
    #[cfg(target_arch = "x86_64")]
    #[target_feature(enable = "avx512f,avx512bw")]
    unsafe fn tiles(&self, rows: usize, x: &[f32], xq: &mut [u8], out: &mut [f32], how: Put) {
        use std::arch::x86_64::*;
        let (n, m) = (self.n, self.m);
        let mut lo = [(0f32, 0f32); 256];
        // sums 0, 1 (first sixteen rows) and 2, 3 (the next), inputs 4 and 5, weights 6 and 7
        let (full, mut was) = (ours(), Cfg([0; 64]));
        asm!("sttilecfg [{w}]", w = in(reg) &mut was, options(nostack));
        #[repr(C, align(64))]
        struct Sums([i32; 1024]);
        let mut z = std::mem::MaybeUninit::<Sums>::uninit();
        let z = z.as_mut_ptr() as *mut i32;
        for r1 in (0..rows).step_by(256) {
            let all = 256.min(rows - r1);
            for r in 0..all { lo[r] = spread(x.as_ptr().add((r1 + r) * n), n, xq.as_mut_ptr().add((r1 + r) * n)) }
            let rest = all % 32;
            // the whole pairs of tiles first, then what is left with tiles cut to its rows
            for (from, to, k) in [(0, all - rest, 32), (all - rest, all, rest)] {
                if from == to { continue; }
                let mut cfg = Cfg(full.0);
                if k < 16 { for t in [0, 1, 4] { cfg.0[48 + t] = k as u8 } } else if k > 16 { for t in [2, 3, 5] { cfg.0[48 + t] = (k - 16) as u8 } }
                asm!("ldtilecfg [{m}]", m = in(reg) &cfg, options(nostack, readonly));
                for c in (0..m).step_by(32) {
                    let w = (self.w.as_ptr() as *const i8).add(c * n);
                    let (s, t, b) = ([0, 16].map(|h| _mm512_loadu_ps(self.s.as_ptr().add(c + h))), [0, 16].map(|h| _mm512_loadu_ps(self.t.as_ptr().add(c + h))), [0, 16].map(|h| _mm512_loadu_ps(self.b.as_ptr().add(c + h))));
                    for r0 in (from..to).step_by(32) {
                        let q = xq.as_ptr().add((r1 + r0) * n);
                        if k > 16 {
                            asm!("tilezero tmm0", "tilezero tmm1", "tilezero tmm2", "tilezero tmm3", options(nostack, nomem));
                            for i in 0..n / 64 { asm!("tileloadd tmm4, [{a} + {n}*1]", "tileloadd tmm6, [{b} + {s}*1]", "tileloadd tmm7, [{d} + {s}*1]", "tdpbusd tmm0, tmm4, tmm6", "tileloadd tmm5, [{e} + {n}*1]", "tdpbusd tmm1, tmm4, tmm7", "tdpbusd tmm2, tmm5, tmm6", "tdpbusd tmm3, tmm5, tmm7",
                                a = in(reg) q.add(64 * i), e = in(reg) q.add(64 * i + 16 * n), n = in(reg) n, b = in(reg) w.add(2048 * i), d = in(reg) w.add(2048 * i + 64), s = in(reg) 128usize, options(nostack, readonly)); }
                            asm!("tilestored [{t} + {s}*1], tmm0", "tilestored [{t} + {s}*1 + 64], tmm1", "tilestored [{u} + {s}*1], tmm2", "tilestored [{u} + {s}*1 + 64], tmm3", t = in(reg) z, u = in(reg) z.add(512), s = in(reg) 128usize, options(nostack));
                        } else {
                            asm!("tilezero tmm0", "tilezero tmm1", options(nostack, nomem));
                            for i in 0..n / 64 { asm!("tileloadd tmm4, [{a} + {n}*1]", "tileloadd tmm6, [{b} + {s}*1]", "tileloadd tmm7, [{d} + {s}*1]", "tdpbusd tmm0, tmm4, tmm6", "tdpbusd tmm1, tmm4, tmm7",
                                a = in(reg) q.add(64 * i), n = in(reg) n, b = in(reg) w.add(2048 * i), d = in(reg) w.add(2048 * i + 64), s = in(reg) 128usize, options(nostack, readonly)); }
                            asm!("tilestored [{t} + {s}*1], tmm0", "tilestored [{t} + {s}*1 + 64], tmm1", t = in(reg) z, s = in(reg) 128usize, options(nostack));
                        }
                        for r in 0..k {
                            let (l, d) = lo[r0 + r]; let (l, d) = (_mm512_set1_ps(l), _mm512_set1_ps(d));
                            let o = out.as_mut_ptr().add((r1 + r0 + r) * m + c);
                            for h in 0..2 {
                                let v = _mm512_cvtepi32_ps(_mm512_load_si512(z.add(32 * r + 16 * h) as *const _));
                                put(o.add(16 * h), _mm512_fmadd_ps(v, _mm512_mul_ps(s[h], d), _mm512_fmadd_ps(t[h], l, b[h])), how);
                            }
                        }
                    }
                }
            }
        }
        asm!("ldtilecfg [{w}]", w = in(reg) &was, options(nostack, readonly));
    }
    /// `go` by 512-bit instructions.
    fn words(&self, rows: usize, x: &[f32], xq: &mut [u8], out: &mut [f32], how: Put) {
        let (n, m) = (self.n, self.m);
        #[cfg(target_arch = "x86_64")]
        // SAFETY: the lengths are checked above and `bytes()` says the instructions exist
        unsafe {
            for r0 in (0..rows).step_by(9) {
                let k = 9.min(rows - r0);
                let mut lo = [(0f32, 0f32); 9];
                for r in 0..k { lo[r] = spread(x.as_ptr().add((r0 + r) * n), n, xq.as_mut_ptr().add(r * n)) }
                for c in (0..m).step_by(32) {
                    let (q, w, o) = (xq.as_ptr(), (self.w.as_ptr() as *const i8).add(c * n), out.as_mut_ptr().add(r0 * m + c));
                    let (s, t, b) = (self.s.as_ptr().add(c), self.t.as_ptr().add(c), self.b.as_ptr().add(c));
                    match k { 1 => bblock::<1>(q, n, w, s, t, b, &lo, o, m, how), 2 => bblock::<2>(q, n, w, s, t, b, &lo, o, m, how), 3 => bblock::<3>(q, n, w, s, t, b, &lo, o, m, how), 4 => bblock::<4>(q, n, w, s, t, b, &lo, o, m, how), 5 => bblock::<5>(q, n, w, s, t, b, &lo, o, m, how),
                        6 => bblock::<6>(q, n, w, s, t, b, &lo, o, m, how), 7 => bblock::<7>(q, n, w, s, t, b, &lo, o, m, how), 8 => bblock::<8>(q, n, w, s, t, b, &lo, o, m, how), _ => bblock::<9>(q, n, w, s, t, b, &lo, o, m, how) }
                }
            }
        }
    }
}
/// A row as bytes; gives its smallest number and its step.
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx512f,avx512bw")]
unsafe fn spread(x: *const f32, n: usize, q: *mut u8) -> (f32, f32) {
    use std::arch::x86_64::*;
    let (mut a, mut b) = (_mm512_loadu_ps(x), _mm512_loadu_ps(x));
    for i in 1..n / 16 { let v = _mm512_loadu_ps(x.add(16 * i)); a = _mm512_min_ps(a, v); b = _mm512_max_ps(b, v); }
    let lo = _mm512_reduce_min_ps(a); let d = ((_mm512_reduce_max_ps(b) - lo) / 255.0).max(1e-12);
    let (l, inv) = (_mm512_set1_ps(lo), _mm512_set1_ps(1.0 / d));
    for i in 0..n / 16 { _mm_storeu_si128(q.add(16 * i) as *mut __m128i, _mm512_cvtusepi32_epi8(_mm512_cvtps_epu32(_mm512_mul_ps(_mm512_sub_ps(_mm512_loadu_ps(x.add(16 * i)), l), inv)))) }
    (lo, d)
}
#[cfg(target_arch = "x86_64")]
#[target_feature(enable = "avx512f,avx512bw,avx512vnni")]
unsafe fn bblock<const R: usize>(q: *const u8, n: usize, w: *const i8, s: *const f32, t: *const f32, b: *const f32, lo: &[(f32, f32); 9], out: *mut f32, m: usize, how: Put) {
    use std::arch::x86_64::*;
    let (mut a, mut c) = ([_mm512_setzero_si512(); R], [_mm512_setzero_si512(); R]);
    for i in 0..n / 4 {
        let (p, u) = (_mm512_loadu_si512(w.add(128 * i) as *const _), _mm512_loadu_si512(w.add(128 * i + 64) as *const _));
        for r in 0..R { let v = _mm512_set1_epi32((q.add(r * n + 4 * i) as *const i32).read_unaligned()); a[r] = _mm512_dpbusd_epi32(a[r], v, p); c[r] = _mm512_dpbusd_epi32(c[r], v, u); }
    }
    for (h, z) in [(0, &a), (16, &c)] {
        let (s, t, b) = (_mm512_loadu_ps(s.add(h)), _mm512_loadu_ps(t.add(h)), _mm512_loadu_ps(b.add(h)));
        for r in 0..R { put(out.add(r * m + h), _mm512_fmadd_ps(_mm512_cvtepi32_ps(z[r]), _mm512_mul_ps(s, _mm512_set1_ps(lo[r].1)), _mm512_fmadd_ps(t, _mm512_set1_ps(lo[r].0), b)), how) }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn blocks_match_plain_sums() {
        if have() || !wide() { eprintln!("tiles, or no 512-bit instructions: nothing tested (run it with MG_NOTILES=1)"); return; }
        let (n, m) = (96, 128);
        let f = |i: usize| ((i * 7919 % 1009) as f32 / 1009.0) - 0.5;
        let (w, b): (Vec<f32>, Vec<f32>) = ((0..n * m).map(f).collect(), (0..m).map(f).collect());
        let mat = Mat::new(&w, &b, n, m);
        for rows in 1..=28 {
            let x: Vec<f32> = (0..rows * n).map(|i| f(i + 31)).collect();
            let mut out = vec![0f32; rows * m];
            mat.go(rows, &x, &mut [], &mut out);
            for r in 0..rows { for j in 0..m { let want: f32 = b[j] + (0..n).map(|i| x[r * n + i] * w[i * m + j]).sum::<f32>(); assert!((want - out[r * m + j]).abs() < 1e-4); } }
        }
    }
    #[test]
    fn bytes_match_plain_sums() {
        if !bytes() { eprintln!("no 8-bit products: nothing tested"); return; }
        let (n, m) = (128, 384);
        let f = |i: usize| ((i * 7919 % 1009) as f32 / 1009.0) - 0.5;
        let (w, b): (Vec<f32>, Vec<f32>) = ((0..n * m).map(f).collect(), (0..m).map(f).collect());
        let mat = Bytes::new(&w, &b, n, m);
        for rows in (1..=70).chain([255, 256, 257, 300]) {
            let x: Vec<f32> = (0..rows * n).map(|i| 3.0 * f(i + 31) + 0.5).collect();
            let mut out = vec![0f32; rows * m];
            mat.go(rows, &x, &mut vec![], &mut out, Put::Set);
            let mut two = vec![0f32; rows * m];
            mat.words(rows, &x, &mut vec![0; rows * n], &mut two, Put::Set);
            for how in [Put::Relu, Put::Add] { let (mut p, mut q) = (vec![0.25f32; rows * m], vec![0.25f32; rows * m]); mat.go(rows, &x, &mut vec![], &mut p, how); mat.words(rows, &x, &mut vec![0; rows * n], &mut q, how); assert!(p == q && p.iter().zip(&two).all(|(a, b)| *a == if how == Put::Add { 0.25 + b } else { b.max(0.0) }), "{rows} rows, {how:?}"); }
            assert!(out == two, "{rows} rows: tiles and instructions differ");
            // rounding both to a 250th: errors of a hundredth on sums of 128 products
            for r in 0..rows { for j in 0..m { let want: f32 = b[j] + (0..n).map(|i| x[r * n + i] * w[i * m + j]).sum::<f32>(); assert!((want - out[r * m + j]).abs() < 0.1, "{want} {}", out[r * m + j]); } }
        }
    }
    #[test]
    fn tiles_match_plain_sums() {
        if !have() { eprintln!("no tiles on this machine: nothing tested"); return; }
        let (n, m, rows) = (64, 192, 32);
        let mut s = 12345u64;
        let mut rnd = || { s = s.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407); ((s >> 33) as f32 / (1u64 << 31) as f32) - 0.5 };
        let w: Vec<f32> = (0..n * m).map(|_| rnd()).collect();
        let b: Vec<f32> = (0..m).map(|_| rnd()).collect();
        let x: Vec<f32> = (0..rows * n).map(|_| rnd() * 4.0).collect();
        let mut xh = vec![0u16; rows * n];
        halves(&x, &mut xh);
        let mut out = vec![0f32; rows * m];
        Mat::new(&w, &b, n, m).apply(rows, &xh, &mut out);
        let mut worst = 0f32;
        for r in 0..rows { for j in 0..m {
            let want: f32 = b[j] + (0..n).map(|i| x[r * n + i] * w[i * m + j]).sum::<f32>();
            worst = worst.max((want - out[r * m + j]).abs());
        } }
        // 16-bit floats keep about three digits; sums of 64 products of size ~1 land within a few hundredths
        assert!(worst < 0.08, "worst difference {worst}");
        eprintln!("worst difference {worst}");
    }
}
