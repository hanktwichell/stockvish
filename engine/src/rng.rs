//! Random numbers. Every random decision in the simulator goes through `Rng::random(n)` (uniform in 0..n), the
//! same primitive Showdown's PRNG offers, so a fixed-value RNG gives the same choices in both simulators.

pub trait Rng {
    /// Uniform integer in 0..n (n >= 1).
    fn random(&mut self, n: u32) -> u32;
    /// Showdown's randomChance(num, den): random(den) < num.
    fn chance(&mut self, num: u32, den: u32) -> bool {
        self.random(den) < num
    }
    /// Uniform in lo..hi.
    fn range(&mut self, lo: u32, hi: u32) -> u32 {
        lo + self.random(hi - lo)
    }
    /// Whether ties in speed are shuffled (fixed RNGs keep the given order, as Showdown's shuffle no-op does).
    fn shuffles(&self) -> bool {
        true
    }
}

/// xoshiro256** seeded by splitmix64: fast and good.
#[derive(Clone, Debug)]
pub struct Xoshiro {
    s: [u64; 4],
}

impl Xoshiro {
    pub fn new(seed: u64) -> Xoshiro {
        let mut z = seed;
        let mut s = [0u64; 4];
        for x in s.iter_mut() {
            z = z.wrapping_add(0x9E3779B97F4A7C15);
            let mut r = z;
            r = (r ^ (r >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
            r = (r ^ (r >> 27)).wrapping_mul(0x94D049BB133111EB);
            *x = r ^ (r >> 31);
        }
        Xoshiro { s }
    }
    #[inline]
    pub fn next_u64(&mut self) -> u64 {
        let result = self.s[1].wrapping_mul(5).rotate_left(7).wrapping_mul(9);
        let t = self.s[1] << 17;
        self.s[2] ^= self.s[0];
        self.s[3] ^= self.s[1];
        self.s[1] ^= self.s[2];
        self.s[0] ^= self.s[3];
        self.s[2] ^= t;
        self.s[3] = self.s[3].rotate_left(45);
        result
    }
    pub fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 * (1.0 / (1u64 << 53) as f64)
    }
}

impl Rng for Xoshiro {
    #[inline]
    fn random(&mut self, n: u32) -> u32 {
        ((self.next_u64() >> 32) * n as u64 >> 32) as u32
    }
}

/// Always returns floor(f * n): f = 0 makes every chance succeed (all crits, max damage roll, every secondary),
/// f near 1 makes them all fail (min roll, no crits). Matches the differential-test RNG on the Showdown side.
#[derive(Clone, Debug)]
pub struct FixedRng {
    pub f: f64,
}

impl Rng for FixedRng {
    fn random(&mut self, n: u32) -> u32 {
        ((self.f * n as f64).floor() as u32).min(n.saturating_sub(1))
    }
    fn shuffles(&self) -> bool {
        false
    }
}
