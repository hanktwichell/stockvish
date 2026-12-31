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

/// out = b + x·W for rows of x. Inputs a multiple of 32, outputs of 16.
pub struct Mat { pub n: usize, pub m: usize, w: Vec<u16>, b: Vec<f32>, /** For `rows`: blocks of 32 outputs, in each the weights input by input. */ p: Vec<f32> }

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
                let (a, w, b, o) = (x.as_ptr().add(r0 * n), self.p.as_ptr().add(c * n), self.b.as_ptr().add(c), out.as_mut_ptr().add(r0 * m + c));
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
            return Mat { n, m, w: vec![], b: b.to_vec(), p };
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
