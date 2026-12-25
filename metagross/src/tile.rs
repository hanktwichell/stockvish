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
pub struct Mat { pub n: usize, pub m: usize, w: Vec<u16>, b: Vec<f32> }
impl Mat {
    /// `w` is stored [in][out] as in the network file.
    pub fn new(w: &[f32], b: &[f32], n: usize, m: usize) -> Mat {
        assert!(n % 32 == 0 && m % 16 == 0 && w.len() == n * m && b.len() == m);
        let ics = n / 32;
        let mut t = vec![0u16; (m / 16) * ics * 512];
        // a tile for a block of 16 outputs and 32 inputs: row k holds, for each output, the weights of inputs 2k and 2k+1
        for oc in 0..m / 16 { for ic in 0..ics { let at = (oc * ics + ic) * 512; for k in 0..16 { for j in 0..16 { for h in 0..2 {
            t[at + k * 32 + 2 * j + h] = half(w[(32 * ic + 2 * k + h) * m + 16 * oc + j]);
        } } } } }
        Mat { n, m, w: t, b: b.to_vec() }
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
