//! The larger value network. Each Pokémon is read with its species, item, ability and moves; then every Pokémon looks at each
//! opposing one (who hits whom how hard, who moves first), and what it sees joins its own reading before the sides are summed.
use crate::battle::*;
use crate::dex::*;
use crate::net::{add, encode_more, Input, Live, Row, GF, MF, NOWHERE, SF};
use crate::pilot::*;
use crate::search::Judge;

/// What is known of one Pokémon attacking another
pub const PF: usize = 12;
pub const IDS: usize = 7;
#[derive(Clone)] pub struct Wide { pub base: Input, /// species, item, ability, moves, as rows after the plain inputs
    pub ids: [[u16; IDS]; 8], /// `[side][attacker][target]`, by input place
    pub pair: [[[[f32; PF]; 4]; 4]; 2] }
impl Default for Wide { fn default() -> Self { Wide { base: Input { mon: [[0.0; MF]; 8], there: [false; 8], side: [[0.0; SF]; 2], field: [0.0; GF] }, ids: [[0; IDS]; 8], pair: [[[[0.0; PF]; 4]; 4]; 2] } } }
/// Row 0 is "nothing"; then species, items, abilities, moves
pub fn vocabulary() -> usize { let d = dex(); 1 + d.species.len() + d.items.len() + 256 + d.moves.len() }

#[inline(always)] pub fn read(b: &Battle, c: &Chart, x: &mut Wide) {
    *x = Wide::default(); let (sp, hit, place) = encode_more(b, c, &mut x.base); let d = dex(); let (s0, i0) = (1, 1 + d.species.len()); let a0 = i0 + d.items.len(); let m0 = a0 + 256; let tr = b.tr > 0;
    let pos = |s: usize, i: usize| b.sides[s].act.iter().position(|&a| a == i as u8);
    for s in 0..2 { for i in 0..4 { let at = place[s][i]; if at == NOWHERE { continue; } let m = &b.sides[s].mons[i]; let e = &mut x.ids[at];
        e[0] = (s0 + m.sp as usize) as u16; if m.item_ix != u16::MAX { e[1] = (i0 + m.item_ix as usize) as u16; } e[2] = (a0 + m.v.ab as usize) as u16; for k in 0..m.nm as usize { e[3 + k] = (m0 + m.moves[k] as usize) as u16; }
        let p = pos(s, i).map(|k| s * 2 + k); let v = p.map_or(m.stats[5] as i32, |p| sp[p]) as f32;
        for j in 0..4 { let to = place[1 - s][j]; if to == NOWHERE { continue; } let o = &b.sides[1 - s].mons[j]; let q = pos(1 - s, j).map(|k| (1 - s) * 2 + k); let w = q.map_or(o.stats[5] as i32, |q| sp[q]) as f32;
            let f = &mut x.pair[s][at & 3][to & 3]; let full = o.stats[0] as f32 / o.hp as f32; let g = c.best[s][i][j] * full; let more = &c.more[s][i][j];
            f[0] = g.min(2.0); f[1] = (g >= 1.0) as u8 as f32; for k in 0..4 { f[2 + k] = (more[k] * full).min(2.0); }
            let lead = 2.0 * (v - w) / (v + w).max(1.0) * if tr { -1.0 } else { 1.0 }; f[6] = (lead > 0.0) as u8 as f32; f[7] = lead;
            if let (Some(p), Some(q)) = (p, q) { let h = hit[p][q]; f[8] = 1.0; f[9] = h.min(2.0); f[10] = (h >= 1.0) as u8 as f32; f[11] = (h >= 1.09) as u8 as f32; } }
    } }
}

pub const D: usize = 192; pub const EYE: usize = 64; pub const M: usize = 128; pub const H1: usize = 192; pub const H2: usize = 32;
const HALF: usize = 2 * M + SF;
/// The plain inputs before this one don't change while a Pokémon stays the same: its stats, moves and types
const STILL: usize = 42;
/// A layer whose inputs are never negative. On processors that can (AVX-512 VNNI), the inputs are rounded to 8 bits, scaled by
/// the largest of them, and so are the weights, scaled for each output; four inputs then take as long as one, and four times
/// as many weights fit in the cache. A win chance moves by about 0.002. Elsewhere it is an ordinary layer.
struct Layer<const N: usize> { rows: Vec<Row<N>>, small: Vec<Row<N>>, /// one step of each output's weights
    step: Row<N> }
fn fast() -> bool { #[cfg(target_arch = "x86_64")] { std::is_x86_feature_detected!("avx512f") && std::is_x86_feature_detected!("avx512vl") && std::is_x86_feature_detected!("avx512vnni") } #[cfg(not(target_arch = "x86_64"))] { false } }
impl<const N: usize> Layer<N> {
    fn new(rows: Vec<Row<N>>) -> Self {
        let step = Row(std::array::from_fn(|o| rows.iter().fold(1e-9f32, |m, r| m.max(r.0[o].abs())) / 127.0));
        // four inputs' weights for an output lie in the four bytes of one place, first input lowest
        let small = rows.chunks(4).map(|c| Row(std::array::from_fn(|o| f32::from_bits(u32::from_le_bytes(std::array::from_fn(|k| c.get(k).map_or(0, |r| (r.0[o] / step.0[o]).round() as i8 as u8))))))).collect();
        Layer { rows, small, step }
    }
    /// Adds this layer's output for each of up to eight inputs. A stretch of outputs is done for all of them before the next, so
    /// that only the first has to fetch the weights.
    #[inline(always)] fn add(&self, o: &mut [Row<N>], x: &[&[f32]], fast: bool) {
        #[cfg(target_arch = "x86_64")] if fast { return unsafe { self.quick(o, x) }; }
        let _ = fast; let mut z = Live::new(); for (o, x) in o.iter_mut().zip(x) { z.n = 0; z.take(x, 0); add(o, &self.rows, &z) }
    }
    #[cfg(target_arch = "x86_64")] #[target_feature(enable = "avx512f,avx512vl,avx512vnni")] unsafe fn quick(&self, o: &mut [Row<N>], x: &[&[f32]]) { unsafe {
        use std::arch::x86_64::*; const MOST: usize = 80; assert!(x.len() <= 8 && o.len() == x.len() && x.iter().all(|x| x.len() <= self.rows.len() && x.len() <= 4 * MOST));
        let mut at = [[0u32; MOST + 4]; 8]; let mut v = [[0i32; MOST + 4]; 8]; let mut n = [0; 8]; let mut size = [0.0f32; 8];        // the groups of four that aren't all zero
        for (j, x) in x.iter().enumerate() { let part = |k: usize| { let left = x.len() - k; if left >= 16 { 0xFFFFu16 } else { (1u16 << left) - 1 } };
            let mut top = _mm512_setzero_ps(); let mut k = 0; while k < x.len() { top = _mm512_max_ps(top, _mm512_maskz_loadu_ps(part(k), x.as_ptr().add(k))); k += 16; }
            let top = _mm512_reduce_max_ps(top); if top <= 0.0 { continue; } size[j] = top / 255.0; let scale = _mm512_set1_ps(255.0 / top); let mut m = 0; let mut k = 0;
            while k < x.len() { let q = _mm512_cvtusepi32_epi8(_mm512_cvtps_epi32(_mm512_mul_ps(_mm512_maskz_loadu_ps(part(k), x.as_ptr().add(k)), scale))); let some = _mm_test_epi32_mask(q, q);
                _mm_storeu_si128(v[j].as_mut_ptr().add(m) as *mut _, _mm_maskz_compress_epi32(some, q)); _mm_storeu_si128(at[j].as_mut_ptr().add(m) as *mut _, _mm_maskz_compress_epi32(some, _mm_add_epi32(_mm_setr_epi32(0, 1, 2, 3), _mm_set1_epi32(k as i32 / 4)))); m += some.count_ones() as usize; k += 16; }
            n[j] = m; }
        let mut from = 0;
        while from < N { let regs = match (N - from) / 16 { 0 => unreachable!(), z @ 1..=4 => z, 5..=7 => 4, _ => 8 };
            for j in 0..x.len() { if n[j] == 0 { continue; } let mut a = [_mm512_setzero_si512(); 8]; let (at, v) = (&at[j], &v[j]);
                macro_rules! go { ($($q:literal)*) => { for z in 0..n[j] { let d = _mm512_set1_epi32(*v.get_unchecked(z)); let r = self.small.get_unchecked(*at.get_unchecked(z) as usize).0.as_ptr().add(from); $( a[$q] = _mm512_dpbusd_epi32(a[$q], d, _mm512_loadu_si512(r.add(16 * $q) as *const _)); )* } } }
                match regs { 8 => go!(0 1 2 3 4 5 6 7), 4 => go!(0 1 2 3), 3 => go!(0 1 2), 2 => go!(0 1), 1 => go!(0), _ => unreachable!() }
                let back = _mm512_set1_ps(size[j]); for q in 0..regs { let p = o[j].0.as_mut_ptr().add(from + 16 * q); let step = _mm512_mul_ps(back, _mm512_loadu_ps(self.step.0.as_ptr().add(from + 16 * q))); _mm512_storeu_ps(p, _mm512_fmadd_ps(_mm512_cvtepi32_ps(a[q]), step, _mm512_loadu_ps(p))); } }
            from += 16 * regs; }
    } }
}
/// The unchanging part of the Pokémon read lately, so that it is added up once a search and not at every position
struct Known { of: u32, plain: [f32; STILL], ids: [u16; IDS], sum: Row<D> }
const KNOWN: usize = 128;
thread_local! { static SEEN: std::cell::RefCell<Vec<Known>> = const { std::cell::RefCell::new(Vec::new()) }; }
static NETS: std::sync::atomic::AtomicU32 = std::sync::atomic::AtomicU32::new(1);
pub struct Deep { me: u32, fast: bool, w0: Vec<Row<D>>, b0: Row<D>, /// own and foe's part of what a pair shows, side by side
    look: Layer<{ 2 * EYE }>, /// from both ends of a pair at once: the first's view, then the second's
    v: Vec<Row<{ 2 * EYE }>>, bv: Row<EYE>, w1: Layer<M>, b1: Row<M>, side: Layer<{ 2 * H1 }>, field: Vec<Row<H1>>, b2: Row<H1>, w3: Layer<H2>, b3: Row<H2>, w4: Row<H2> }
impl Deep {
    /// Little-endian f32s: w0 (plain inputs, then the vocabulary) b0 look v bv w1 b1 w2 b2 w3 b3 w4, input-major
    pub fn load(raw: &[u8]) -> Deep { Deep::with(raw, fast()) }
    /// The same with or without the 8-bit layers
    pub fn with(raw: &[u8], fast: bool) -> Deep {
        let mut it = raw.chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])); fn row<const N: usize>(it: &mut dyn Iterator<Item = f32>) -> Row<N> { Row(std::array::from_fn(|_| it.next().expect("network file too short"))) }
        let w0 = (0..MF + vocabulary()).map(|_| row(&mut it)).collect(); let b0 = row(&mut it); let look = Layer::new((0..D).map(|_| row(&mut it)).collect()); let one: Vec<Row<EYE>> = (0..2 * PF).map(|_| row(&mut it)).collect(); let v = (0..2 * PF).map(|i| Row(std::array::from_fn(|k| if k < EYE { one[i].0[k] } else { one[(i + PF) % (2 * PF)].0[k - EYE] }))).collect(); let bv = row(&mut it);
        let w1 = Layer::new((0..D + 2 * EYE).map(|_| row(&mut it)).collect()); let b1 = row(&mut it); let w2: Vec<Row<H1>> = (0..2 * HALF + GF).map(|_| row(&mut it)).collect(); let b2 = row(&mut it);
        let n = Deep { me: NETS.fetch_add(1, std::sync::atomic::Ordering::Relaxed), fast, w0, b0, look, v, bv, w1, b1, side: Layer::new((0..HALF).map(|i| Row(std::array::from_fn(|k| if k < H1 { w2[i].0[k] } else { w2[HALF + i].0[k - H1] }))).collect()), field: w2[2 * HALF..].to_vec(), b2, w3: Layer::new((0..H1).map(|_| row(&mut it)).collect()), b3: row(&mut it), w4: row(&mut it) };
        assert!(it.next().is_none(), "network file too long"); n
    }
    /// Only the part up to each Pokémon's second reading, for `policy.rs`; the rest is empty
    pub fn front(raw: &[u8]) -> Deep { let mut v = raw.to_vec(); v.resize(raw.len() + 4 * ((2 * HALF + GF) * H1 + H1 + H1 * H2 + H2 + H2), 0); Deep::load(&v) }
    /// What it gives: a reading of each Pokémon, and both sides' sums with what is known of the side
    pub fn front_of(&self, x: &Wide) -> ([[f32; M]; 8], [[f32; HALF]; 2]) {
        #[cfg(target_arch = "x86_64")] if self.fast { return SEEN.with_borrow_mut(|seen| unsafe { self.front_wide(x, seen) }); }
        SEEN.with_borrow_mut(|seen| self.half(x, seen))
    }
    #[cfg(target_arch = "x86_64")] #[target_feature(enable = "avx512f,avx512vl,avx512vnni,avx2,fma,popcnt")] unsafe fn front_wide(&self, x: &Wide, seen: &mut Vec<Known>) -> ([[f32; M]; 8], [[f32; HALF]; 2]) { self.half(x, seen) }
    /// Own reading of the Pokémon at place k
    #[inline(always)] fn mon(&self, x: &Wide, k: usize, seen: &mut Vec<Known>, z: &mut Live) -> Row<D> {
        if seen.is_empty() { seen.extend((0..KNOWN).map(|_| Known { of: 0, plain: [0.0; STILL], ids: [0; IDS], sum: Row([0.0; D]) })); }
        let (f, ids) = (&x.base.mon[k], &x.ids[k]); let plain: &[f32; STILL] = f[..STILL].try_into().unwrap();
        let at = ids.iter().fold((f[1] * 150.0 + f[2] * 450.0 + f[5] * 1350.0 + f[7]) as u32, |h, &i| h.wrapping_mul(31).wrapping_add(i as u32)).wrapping_mul(0x9E37_79B1) as usize >> 25; let e = &mut seen[at % KNOWN];
        if e.of != self.me || e.ids != *ids || e.plain != *plain {
            z.n = 0; z.take(plain, 0); for &i in ids { if i > 0 { z.i[z.n] = MF as u32 + i as u32; z.v[z.n] = 1.0; z.n += 1; } } e.sum = self.b0; add(&mut e.sum, &self.w0, z); e.of = self.me; e.ids = *ids; e.plain = *plain; }
        let mut h = e.sum; z.n = 0; z.take(&f[STILL..], STILL); add(&mut h, &self.w0, z); for v in &mut h.0 { *v = v.max(0.0); } h
    }
    pub fn run(&self, x: &Wide) -> f32 {
        #[cfg(target_arch = "x86_64")] if self.fast { return SEEN.with_borrow_mut(|seen| unsafe { self.wide(x, seen) }); }
        SEEN.with_borrow_mut(|seen| self.through(x, seen))
    }
    /// The same, compiled for these processors as a whole
    #[cfg(target_arch = "x86_64")] #[target_feature(enable = "avx512f,avx512vl,avx512vnni,avx2,fma,popcnt")] unsafe fn wide(&self, x: &Wide, seen: &mut Vec<Known>) -> f32 { self.through(x, seen) }
    #[cfg(target_arch = "x86_64")] #[target_feature(enable = "avx512f,avx512vl,avx512vnni,avx2,fma,popcnt")] unsafe fn whole(&self, b: &Battle, c: &Chart, seen: &mut Vec<Known>) -> f32 { let mut x = Wide::default(); read(b, c, &mut x); self.through(&x, seen) }
    #[inline(always)] fn half(&self, x: &Wide, known: &mut Vec<Known>) -> ([[f32; M]; 8], [[f32; HALF]; 2]) {
        let mut read = [[0.0f32; M]; 8]; let mut sides = [[0.0f32; HALF]; 2]; for s in 0..2 { sides[s][2 * M..].copy_from_slice(&x.base.side[s]); }
        let mut z = Live::new(); let mut h = [Row([0.0f32; D]); 8]; let mut eye = [Row([0.0f32; 2 * EYE]); 8]; let fast = self.fast;
        let mut who = [0; 8]; let mut n = 0; for k in 0..8 { if x.base.there[k] { h[n] = self.mon(x, k, known, &mut z); who[n] = k; n += 1; } } if n == 0 { return (read, sides); }
        let ins: [&[f32]; 8] = std::array::from_fn(|i| &h[i].0[..]); self.look.add(&mut eye[..n], &ins[..n], fast);
        let mut all = [[0.0f32; D + 2 * EYE]; 8]; for i in 0..n { all[i][..D].copy_from_slice(&h[i].0); }
        for i in 0..n { let a = who[i]; if a > 3 { break; } for j in i + 1..n { if who[j] < 4 { continue; } let t = who[j] - 4;
            let mut p = Row([0.0f32; 2 * EYE]); for q in 0..EYE { p.0[q] = self.bv.0[q] + eye[i].0[q] + eye[j].0[EYE + q]; p.0[EYE + q] = self.bv.0[q] + eye[j].0[q] + eye[i].0[EYE + q]; }
            z.n = 0; z.take(&x.pair[0][a][t], 0); z.take(&x.pair[1][t][a], PF); add(&mut p, &self.v, &z);
            let o = &mut all[i][if t < 2 { D } else { D + EYE }..][..EYE]; for q in 0..EYE { o[q] += p.0[q].max(0.0); } let o = &mut all[j][if a < 2 { D } else { D + EYE }..][..EYE]; for q in 0..EYE { o[q] += p.0[EYE + q].max(0.0); } } }
        let mut m = [self.b1; 8]; let ins: [&[f32]; 8] = std::array::from_fn(|i| &all[i][..]); self.w1.add(&mut m[..n], &ins[..n], fast);
        for i in 0..n { let k = who[i]; let o = &mut sides[k / 4][if k % 4 < 2 { 0 } else { M }..][..M]; for q in 0..M { let v = m[i].0[q].max(0.0); read[k][q] = v; o[q] += v; } }
        (read, sides)
    }
    #[inline(always)] fn through(&self, x: &Wide, known: &mut Vec<Known>) -> f32 {
        if !x.base.there.contains(&true) { return 0.5; } let fast = self.fast; let mut z = Live::new(); let (_, sides) = self.half(x, known);
        let mut part = [Row([0.0f32; 2 * H1]); 2]; self.side.add(&mut part, &[&sides[0], &sides[1]], fast);
        let mut f = self.b2; z.n = 0; z.take(&x.base.field, 0); add(&mut f, &self.field, &z);
        let mut out = [0.0f32; 2];
        for us in 0..2 { let mut g = self.b3; let mut t = [0.0f32; H1]; for i in 0..H1 { t[i] = (f.0[i] + part[us].0[i] + part[1 - us].0[H1 + i]).max(0.0); } self.w3.add(std::slice::from_mut(&mut g), &[&t], fast); for i in 0..H2 { out[us] += g.0[i].max(0.0) * self.w4.0[i]; } }
        1.0 / (1.0 + (out[1] - out[0]).exp())
    }
}
impl Judge for Deep { fn value(&self, b: &Battle, c: &Chart) -> f32 {
    #[cfg(target_arch = "x86_64")] if self.fast { return SEEN.with_borrow_mut(|seen| unsafe { self.whole(b, c, seen) }); }
    let mut x = Wide::default(); read(b, c, &mut x); self.run(&x) } }
/// Either network, told apart by the size of its file
pub fn judge(file: &str) -> Box<dyn Judge + Send + Sync> { judge_of(&std::fs::read(file).unwrap_or_else(|e| panic!("{file}: {e}"))) }
pub fn judge_of(raw: &[u8]) -> Box<dyn Judge + Send + Sync> { if raw.len() < 200_000 { Box::new(crate::net::Net::load(raw)) } else { Box::new(Deep::load(raw)) } }
/// One network for the search, another for what the predictions see (`Judge::quick`) and a third to choose the moves worth
/// searching (`Judge::brief`)
pub struct Three { pub search: Box<dyn Judge + Send + Sync>, pub quick: Box<dyn Judge + Send + Sync>, pub brief: Box<dyn Judge + Send + Sync>, pub policy: Option<crate::policy::Policy> }
impl Judge for Three { fn value(&self, b: &Battle, c: &Chart) -> f32 { self.search.value(b, c) } fn quick(&self, b: &Battle, c: &Chart) -> f32 { self.quick.value(b, c) } fn brief(&self, b: &Battle, c: &Chart) -> f32 { self.brief.value(b, c) } fn moves(&self, b: &Battle, c: &Chart) -> Option<[Vec<(Joint, f32)>; 2]> { self.policy.as_ref().map(|p| p.joints(b, c)) } }
