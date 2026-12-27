//! The value network: a small encoder shared by all eight Pokémon, summed over each side's active and benched ones, then two
//! layers over both sides and the field. It scores (us, them) and (them, us) and takes the difference, so a position and its
//! mirror image always add up to one. Trained on self-play by `tools/train.py`.
use crate::battle::*;
use crate::dex::*;
use crate::pilot::*;
use crate::search::Judge;

pub const MF: usize = 96;
pub const SF: usize = 12;
pub const GF: usize = 12;
/// One position: side 0's two active and two benched Pokémon, then side 1's (zeros where there is none), the sides, the field
#[derive(Clone)] pub struct Input { pub mon: [[f32; MF]; 8], pub there: [bool; 8], pub side: [[f32; SF]; 2], pub field: [f32; GF] }

/// What about a Pokémon doesn't change in a game (forme aside), filled once per forme
fn fixed(m: &Mon, sp: u16, st: &[u16; 6], f: &mut [f32; MF]) {
    let d = dex(); let _ = sp;
    f[0] = st[0] as f32 / 200.0; for i in 1..6 { f[i] = st[i] as f32 / 150.0; }
    for s in 0..m.nm as usize { let mv = &d.moves[m.moves[s] as usize];
        if mv.cat == Cat::Status { match mv.fx { Fx::Tailwind => f[8] = 1.0, Fx::TrickRoom => f[9] = 1.0, Fx::FollowMe | Fx::RagePowder => f[10] = 1.0, Fx::WideGuard => f[11] = 1.0, Fx::Reflect | Fx::LightScreen | Fx::AuroraVeil => f[12] = 1.0, _ => if mv.stall { f[13] = 1.0 } else if mv.status > 0 { f[14] = 1.0 } else { f[15] = 1.0 } } }
        else { if mv.fx == Fx::FakeOut { f[16] = 1.0; } else if mv.prio > 0 { f[17] = 1.0; } if matches!(mv.target, Target::Foes | Target::AllAdjacent) { f[18] = 1.0; } if mv.cat == Cat::Physical { f[19] = 1.0; } else { f[20] = 1.0; } if mv.acc > 0 && mv.acc < 90 { f[21] += 0.5; } if mv.boom { f[22] = 1.0; } } }
}
const TY: usize = 24;       // 18 types
pub fn encode(b: &Battle, c: &Chart, x: &mut Input) { encode_more(b, c, x); }
/// Also gives the speeds, the present damage shares between those on the field, and which input each Pokémon went to
#[inline(always)] pub(crate) fn encode_more(b: &Battle, c: &Chart, x: &mut Input) -> ([i32; 4], [[f32; 4]; 4], [[usize; 4]; 2]) {
    let mut place = [[NOWHERE; 4]; 2];
    *x = Input { mon: [[0.0; MF]; 8], there: [false; 8], side: [[0.0; SF]; 2], field: [0.0; GF] };
    let tr = b.tr > 0; let mut sp = [0i32; 4]; for p in 0..4 { if b.up(p) { sp[p] = b.speed(p); } }
    let mut hit = [[0.0f32; 4]; 4];      // share of its present HP that p takes off t
    for p in 0..4 { if !b.up(p) { continue; } for t in foes(p) { if b.up(t) { hit[p][t] = best_hit(b, p, t) / b.m(t).hp as f32; } } }
    let first = |p: usize, t: usize| if tr { sp[p] < sp[t] } else { sp[p] > sp[t] };
    for s in 0..2 {
        let sd = &b.sides[s]; let od = &b.sides[1 - s]; let mut back = 2;
        for i in 0..sd.n as usize {
            let m = &sd.mons[i]; if m.hp == 0 { continue; }
            let pos = sd.act.iter().position(|&a| a == i as u8);
            let at = s * 4 + match pos { Some(k) => k, None => { let k = back; back += 1; if k > 3 { continue; } k } };
            place[s][i] = at; x.there[at] = true; let f = &mut x.mon[at];
            fixed(m, m.sp, &m.stats, f); f[6] = 1.0;
            for &t in &m.v.types { if (t as usize) < 18 { f[TY + t as usize] = 1.0; } }
            let hp = m.hp as f32 / m.stats[0] as f32; f[42] = hp; f[43] = (hp >= 1.0) as u8 as f32; f[44] = (hp < 0.5) as u8 as f32;
            match m.status { BRN => f[45] = 1.0, PAR => f[46] = 1.0, SLP | FRZ => { f[47] = 1.0; f[48] = m.ctr as f32 / 3.0; } PSN => f[49] = 1.0, TOX => { f[49] = 1.0; f[50] = 0.3 + m.ctr as f32 / 5.0; } _ => {} }
            if m.item_ix != u16::MAX { f[51] = 1.0; } match m.item { It::FocusSash => if hp >= 1.0 { f[52] = 1.0 }, It::ChoiceScarf => f[53] = 1.0, It::Stone => if m.mega != u16::MAX && !sd.mega_used && m.sp != m.mega { f[54] = 1.0 }, _ => {} }
            match m.v.ab { Ab::Intimidate => f[55] = 1.0, Ab::Drizzle | Ab::Drought | Ab::SandStream | Ab::SnowWarning => f[56] = 1.0, Ab::None => f[57] = 1.0, _ => {} }
            // against everyone still standing, in clear conditions
            let (mut n, mut give, mut take, mut ko, mut kod, mut fast) = (0.0f32, 0.0f32, 0.0f32, 0.0f32, 0.0f32, 0.0f32);
            for j in 0..od.n as usize { let o = &od.mons[j]; if o.hp == 0 { continue; } n += 1.0; let g = c[s][i][j] * o.stats[0] as f32 / o.hp as f32; let h = c[1 - s][j][i] / hp;
                give += g.min(1.0); take += h.min(1.0); if g >= 1.0 { ko += 1.0; } if h >= 1.0 { kod += 1.0; } if m.stats[5] > o.stats[5] { fast += 1.0; } }
            let n = n.max(1.0); f[58] = give / n; f[59] = take / n; f[60] = ko / n; f[61] = kod / n; f[62] = fast / n;
            let Some(k) = pos else { continue };
            let p = s * 2 + k; let v = &m.v; f[7] = 1.0;
            for q in 0..5 { let z = v.boosts[q] as f32 / 2.0; f[63 + q] = z; } f[68] = v.boosts[5] as f32 / 2.0; f[69] = v.boosts[6] as f32 / 2.0;
            f[70] = (v.sub > 0) as u8 as f32; f[71] = (v.conf > 0) as u8 as f32; f[72] = (v.taunt > 0) as u8 as f32; f[73] = (v.encore.0 > 1) as u8 as f32; f[74] = (v.disable.0 > 1) as u8 as f32;
            f[75] = (v.yawn > 0) as u8 as f32; if v.perish > 0 { f[76] = 1.0 - 0.25 * v.perish.min(4) as f32 + 0.25; } f[77] = (v.stall > 1 && v.stall_turn + 1 >= b.turn) as u8 as f32; f[78] = (v.fresh || v.acts == 0) as u8 as f32;
            f[79] = (v.lock != NONE) as u8 as f32; f[80] = (v.recharge || v.charging.0 != NONE) as u8 as f32; f[81] = (v.seed != NONE || v.salt || v.curse || v.trap.0 > 0) as u8 as f32; f[82] = (v.trapped || v.trap.0 > 0) as u8 as f32;
            f[83] = sp[p] as f32 / 200.0;
            let idle = m.status == SLP || m.status == FRZ || v.recharge;
            let t = foes(p); let (h0, h1) = if idle { (0.0, 0.0) } else { (hit[p][t[0]].min(1.3), hit[p][t[1]].min(1.3)) }; f[84] = h0.max(h1); f[85] = h0.min(h1); f[86] = (h0.max(h1) >= 1.0) as u8 as f32;
            let (i0, i1) = (hit[t[0]][p].min(1.3), hit[t[1]][p].min(1.3)); f[87] = i0.max(i1); f[88] = i0 + i1; f[89] = (i0 + i1 >= 1.0) as u8 as f32;
            for q in t { if b.up(q) { if first(p, q) { f[90] += 0.5; f[91] = f64::max(f[91] as f64, hit[p][q].min(1.0) as f64) as f32; if hit[p][q] >= 1.0 && !idle { f[92] += 0.5; } } else if hit[q][p] >= 1.0 { f[93] += 0.5; } } }
            f[94] = (v.commanded || v.commanding) as u8 as f32; f[95] = v.flash as u8 as f32;
        }
        let z = &mut x.side[s]; z[0] = sd.tailwind as f32 / 4.0; z[1] = (sd.tailwind > 0) as u8 as f32; z[2] = sd.reflect.max(sd.veil) as f32 / 5.0; z[3] = sd.lscreen.max(sd.veil) as f32 / 5.0;
        z[4] = sd.mega_used as u8 as f32; z[5] = sd.spikes as f32 / 3.0; z[6] = sd.tspikes as f32 / 2.0; z[7] = sd.rocks as u8 as f32; z[8] = sd.web as u8 as f32;
        let left = sd.mons[..sd.n as usize].iter().filter(|m| m.hp > 0).count(); z[9] = left as f32 / 4.0; z[10] = (left == 1) as u8 as f32; z[11] = (left == 2) as u8 as f32;
    }
    let g = &mut x.field; match b.weather { Weather::Sun => g[0] = 1.0, Weather::Rain => g[1] = 1.0, Weather::Sand => g[2] = 1.0, Weather::Snow => g[3] = 1.0, _ => {} } g[4] = b.wt as f32 / 5.0;
    match b.terrain { Terrain::Electric => g[5] = 1.0, Terrain::Grassy => g[6] = 1.0, Terrain::Misty => g[7] = 1.0, Terrain::Psychic => g[8] = 1.0, _ => {} } g[9] = b.tt as f32 / 5.0; g[10] = b.tr as f32 / 5.0; g[11] = tr as u8 as f32;
    (sp, hit, place)
}
pub(crate) const NOWHERE: usize = 99;

pub const E1: usize = 48; pub const H1: usize = 64; pub const H2: usize = 32;
const IN: usize = 2 * (2 * E1 + SF) + GF;
/// Weights by input, so that a zero input costs nothing. The first trunk layer's rows for a side hold its part as "us" and as
/// "them" next to each other.
#[repr(C, align(64))] #[derive(Clone, Copy)] pub(crate) struct Row<const N: usize>(pub [f32; N]);
pub struct Net { w0: Vec<Row<E1>>, b0: Row<E1>, side: Vec<Row<{ 2 * H1 }>>, field: Vec<Row<H1>>, b1: Row<H1>, w2: Vec<Row<H2>>, b2: Row<H2>, w3: Row<H2> }
/// Inputs that aren't zero
pub(crate) struct Live { pub n: usize, pub i: [u32; 320], pub v: [f32; 320] }
impl Live {
    #[inline(always)] pub fn new() -> Live { Live { n: 0, i: [0; 320], v: [0.0; 320] } }
    #[inline(always)] pub fn take(&mut self, x: &[f32], base: usize) {
        #[cfg(target_arch = "x86_64")] if std::is_x86_feature_detected!("avx512f") { return unsafe { self.take16(x, base) }; }
        for (k, &v) in x.iter().enumerate() { self.i[self.n] = (base + k) as u32; self.v[self.n] = v; self.n += (v != 0.0) as usize; }
    }
    #[cfg(target_arch = "x86_64")] #[target_feature(enable = "avx512f")] unsafe fn take16(&mut self, x: &[f32], base: usize) { unsafe {
        use std::arch::x86_64::*; let step = _mm512_setr_epi32(0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15); let mut k = 0;
        while k < x.len() { let left = x.len() - k; let part: u16 = if left >= 16 { 0xFFFF } else { (1u16 << left) - 1 }; let v = _mm512_maskz_loadu_ps(part, x.as_ptr().add(k)); let m = _mm512_cmp_ps_mask::<_CMP_NEQ_OQ>(v, _mm512_setzero_ps());
            _mm512_storeu_ps(self.v.as_mut_ptr().add(self.n), _mm512_maskz_compress_ps(m, v)); _mm512_storeu_si512(self.i.as_mut_ptr().add(self.n) as *mut _, _mm512_maskz_compress_epi32(m, _mm512_add_epi32(step, _mm512_set1_epi32((base + k) as i32)))); self.n += m.count_ones() as usize; k += 16; }
    } }
}
/// o += sum of v * row i, a few registers of the output at a time so the sums stay in them
#[inline(always)] fn plain<const N: usize>(o: &mut Row<N>, w: &[Row<N>], x: &Live) { for k in 0..x.n { let (r, v) = (&w[x.i[k] as usize].0, x.v[k]); for i in 0..N { o.0[i] += v * r[i]; } } }
#[cfg(target_arch = "x86_64")] #[target_feature(enable = "avx512f")] unsafe fn wide<const N: usize>(o: &mut Row<N>, w: &[Row<N>], x: &Live) { unsafe {
    use std::arch::x86_64::*; let mut at = 0;
    while at < N { let k = match (N - at) / 16 { 0 => unreachable!(), z @ 1..=4 => z, 5..=7 => 4, _ => 8 }; let p = o.0.as_mut_ptr().add(at); let mut a = [_mm512_setzero_ps(); 8]; for q in 0..k { a[q] = _mm512_loadu_ps(p.add(16 * q)); }
        macro_rules! go { ($($q:literal)*) => { { for z in 0..x.n { let v = _mm512_set1_ps(*x.v.get_unchecked(z)); let r = w.get_unchecked(*x.i.get_unchecked(z) as usize).0.as_ptr().add(at); $( a[$q] = _mm512_fmadd_ps(v, _mm512_loadu_ps(r.add(16 * $q)), a[$q]); )* } } } }
        match k { 8 => go!(0 1 2 3 4 5 6 7), 4 => go!(0 1 2 3), 3 => go!(0 1 2), 2 => go!(0 1), 1 => go!(0), _ => unreachable!() }
        for q in 0..k { _mm512_storeu_ps(p.add(16 * q), a[q]); } at += 16 * k; }
} }
#[cfg(target_arch = "x86_64")] #[target_feature(enable = "avx2,fma")] unsafe fn mid<const N: usize>(o: &mut Row<N>, w: &[Row<N>], x: &Live) { unsafe {
    use std::arch::x86_64::*; let mut at = 0;
    while at < N { let k = match (N - at) / 8 { z @ (2 | 4 | 6) => z, 0..=7 => 4, _ => 8 }; let p = o.0.as_mut_ptr().add(at); let mut a = [_mm256_setzero_ps(); 8]; for q in 0..k { a[q] = _mm256_loadu_ps(p.add(8 * q)); }
        macro_rules! go { ($($q:literal)*) => { for z in 0..x.n { let v = _mm256_set1_ps(*x.v.get_unchecked(z)); let r = w.get_unchecked(*x.i.get_unchecked(z) as usize).0.as_ptr().add(at); $( a[$q] = _mm256_fmadd_ps(v, _mm256_loadu_ps(r.add(8 * $q)), a[$q]); )* } } }
        match k { 8 => go!(0 1 2 3 4 5 6 7), 6 => go!(0 1 2 3 4 5), 4 => go!(0 1 2 3), 2 => go!(0 1), _ => unreachable!() }
        for q in 0..k { _mm256_storeu_ps(p.add(8 * q), a[q]); } at += 8 * k; }
} }
#[inline(always)] pub(crate) fn add<const N: usize>(o: &mut Row<N>, w: &[Row<N>], x: &Live) {
    #[cfg(target_arch = "x86_64")] { if std::is_x86_feature_detected!("avx512f") { return unsafe { wide(o, w, x) }; } if std::is_x86_feature_detected!("avx2") && std::is_x86_feature_detected!("fma") { return unsafe { mid(o, w, x) }; } }
    plain(o, w, x)
}
impl Net {
    /// Little-endian f32s in the order w0 b0 w1 b1 w2 b2 w3, input-major
    pub fn load(raw: &[u8]) -> Net {
        let mut it = raw.chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])); fn row<const N: usize>(it: &mut dyn Iterator<Item = f32>) -> Row<N> { Row(std::array::from_fn(|_| it.next().expect("network file too short"))) }
        let w0 = (0..MF).map(|_| row(&mut it)).collect(); let b0 = row(&mut it); let w1: Vec<Row<H1>> = (0..IN).map(|_| row(&mut it)).collect(); let half = 2 * E1 + SF;
        let n = Net { w0, b0, side: (0..half).map(|i| Row(std::array::from_fn(|k| if k < H1 { w1[i].0[k] } else { w1[half + i].0[k - H1] }))).collect(), field: w1[2 * half..].to_vec(), b1: row(&mut it), w2: (0..H1).map(|_| row(&mut it)).collect(), b2: row(&mut it), w3: row(&mut it) };
        assert!(it.next().is_none(), "network file too long"); n
    }
    pub fn run(&self, x: &Input) -> f32 {
        let mut sides = [[0.0f32; 2 * E1]; 2]; let mut z = Live::new();
        for k in 0..8 { if !x.there[k] { continue; } let mut h = self.b0; z.n = 0; z.take(&x.mon[k], 0); add(&mut h, &self.w0, &z);
            let o = &mut sides[k / 4][if k % 4 < 2 { 0 } else { E1 }..][..E1]; for i in 0..E1 { o[i] += h.0[i].max(0.0); } }
        let mut part = [Row([0.0f32; 2 * H1]); 2];
        for s in 0..2 { z.n = 0; z.take(&sides[s], 0); z.take(&x.side[s], 2 * E1); add(&mut part[s], &self.side, &z); }
        let mut f = self.b1; z.n = 0; z.take(&x.field, 0); add(&mut f, &self.field, &z);
        let mut out = [0.0f32; 2];
        for us in 0..2 { let mut h = self.b2; z.n = 0; let t: [f32; H1] = std::array::from_fn(|i| (f.0[i] + part[us].0[i] + part[1 - us].0[H1 + i]).max(0.0)); z.take(&t, 0); add(&mut h, &self.w2, &z); for i in 0..H2 { out[us] += h.0[i].max(0.0) * self.w3.0[i]; } }
        1.0 / (1.0 + (out[1] - out[0]).exp())
    }
}
impl Judge for Net { fn value(&self, b: &Battle, c: &Chart) -> f32 { let mut x = Input { mon: [[0.0; MF]; 8], there: [false; 8], side: [[0.0; SF]; 2], field: [0.0; GF] }; encode(b, c, &mut x); self.run(&x) } }
