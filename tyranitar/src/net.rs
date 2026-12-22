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
pub fn encode(b: &Battle, c: &Chart, x: &mut Input) {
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
            x.there[at] = true; let f = &mut x.mon[at];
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
}

pub const E1: usize = 48; pub const H1: usize = 64; pub const H2: usize = 32;
const IN: usize = 2 * (2 * E1 + SF) + GF;
/// Weights by input, so that a zero input costs nothing
pub struct Net { w0: Vec<[f32; E1]>, b0: [f32; E1], w1: Vec<[f32; H1]>, b1: [f32; H1], w2: Vec<[f32; H2]>, b2: [f32; H2], w3: [f32; H2] }
impl Net {
    /// Little-endian f32s in the order w0 b0 w1 b1 w2 b2 w3, input-major
    pub fn load(raw: &[u8]) -> Net {
        let mut it = raw.chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])); fn row<const N: usize>(it: &mut dyn Iterator<Item = f32>) -> [f32; N] { std::array::from_fn(|_| it.next().expect("network file too short")) }
        let n = Net { w0: (0..MF).map(|_| row(&mut it)).collect(), b0: row(&mut it), w1: (0..IN).map(|_| row(&mut it)).collect(), b1: row(&mut it), w2: (0..H1).map(|_| row(&mut it)).collect(), b2: row(&mut it), w3: row(&mut it) };
        assert!(it.next().is_none(), "network file too long"); n
    }
    #[inline(always)] fn go(&self, x: &Input) -> f32 {
        #[inline(always)] fn add<const N: usize>(o: &mut [f32; N], w: &[f32; N], k: f32) { for i in 0..N { o[i] += k * w[i]; } }
        let mut sides = [[0.0f32; 2 * E1]; 2];
        for k in 0..8 { if !x.there[k] { continue; } let mut h = self.b0; for (w, &v) in self.w0.iter().zip(&x.mon[k]) { if v != 0.0 { add(&mut h, w, v); } }
            let o = &mut sides[k / 4][if k % 4 < 2 { 0 } else { E1 }..][..E1]; for i in 0..E1 { o[i] += h[i].max(0.0); } }
        // the first trunk layer is a sum over inputs: each side's part as "us" and as "them"
        let mut part = [[[0.0f32; H1]; 2]; 2];
        for s in 0..2 { for (role, base) in [(0, 0), (1, 2 * E1 + SF)] { let o = &mut part[s][role]; for i in 0..2 * E1 { let v = sides[s][i]; if v != 0.0 { add(o, &self.w1[base + i], v); } } for i in 0..SF { let v = x.side[s][i]; if v != 0.0 { add(o, &self.w1[base + 2 * E1 + i], v); } } } }
        let mut f = self.b1; for i in 0..GF { let v = x.field[i]; if v != 0.0 { add(&mut f, &self.w1[2 * (2 * E1 + SF) + i], v); } }
        let mut out = [0.0f32; 2];
        for us in 0..2 { let mut h = self.b2; for i in 0..H1 { let v = f[i] + part[us][0][i] + part[1 - us][1][i]; if v > 0.0 { add(&mut h, &self.w2[i], v); } } for i in 0..H2 { if h[i] > 0.0 { out[us] += h[i] * self.w3[i]; } } }
        1.0 / (1.0 + (out[1] - out[0]).exp())
    }
    #[cfg(target_arch = "x86_64")] #[target_feature(enable = "avx2,fma")] unsafe fn fast(&self, x: &Input) -> f32 { self.go(x) }
    pub fn run(&self, x: &Input) -> f32 {
        #[cfg(target_arch = "x86_64")] if std::is_x86_feature_detected!("avx2") && std::is_x86_feature_detected!("fma") { return unsafe { self.fast(x) }; }
        self.go(x)
    }
}
impl Judge for Net { fn value(&self, b: &Battle, c: &Chart) -> f32 { let mut x = Input { mon: [[0.0; MF]; 8], there: [false; 8], side: [[0.0; SF]; 2], field: [0.0; GF] }; encode(b, c, &mut x); self.run(&x) } }
