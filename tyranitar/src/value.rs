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

pub fn read(b: &Battle, c: &Chart, x: &mut Wide) {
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

pub const D: usize = 96; pub const EYE: usize = 32; pub const M: usize = 64; pub const H1: usize = 128; pub const H2: usize = 32;
const HALF: usize = 2 * M + SF;
pub struct Deep { w0: Vec<Row<D>>, b0: Row<D>, /// own and foe's part of what a pair shows, side by side
    look: Vec<Row<{ 2 * EYE }>>, v: Vec<Row<EYE>>, bv: Row<EYE>, w1: Vec<Row<M>>, b1: Row<M>, side: Vec<Row<{ 2 * H1 }>>, field: Vec<Row<H1>>, b2: Row<H1>, w3: Vec<Row<H2>>, b3: Row<H2>, w4: Row<H2> }
impl Deep {
    /// Little-endian f32s: w0 (plain inputs, then the vocabulary) b0 look v bv w1 b1 w2 b2 w3 b3 w4, input-major
    pub fn load(raw: &[u8]) -> Deep {
        let mut it = raw.chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])); fn row<const N: usize>(it: &mut dyn Iterator<Item = f32>) -> Row<N> { Row(std::array::from_fn(|_| it.next().expect("network file too short"))) }
        let w0 = (0..MF + vocabulary()).map(|_| row(&mut it)).collect(); let b0 = row(&mut it); let look = (0..D).map(|_| row(&mut it)).collect(); let v = (0..2 * PF).map(|_| row(&mut it)).collect(); let bv = row(&mut it);
        let w1 = (0..D + 2 * EYE).map(|_| row(&mut it)).collect(); let b1 = row(&mut it); let w2: Vec<Row<H1>> = (0..2 * HALF + GF).map(|_| row(&mut it)).collect(); let b2 = row(&mut it);
        let n = Deep { w0, b0, look, v, bv, w1, b1, side: (0..HALF).map(|i| Row(std::array::from_fn(|k| if k < H1 { w2[i].0[k] } else { w2[HALF + i].0[k - H1] }))).collect(), field: w2[2 * HALF..].to_vec(), b2, w3: (0..H1).map(|_| row(&mut it)).collect(), b3: row(&mut it), w4: row(&mut it) };
        assert!(it.next().is_none(), "network file too long"); n
    }
    pub fn run(&self, x: &Wide) -> f32 {
        let mut z = Live::new(); let mut h = [Row([0.0f32; D]); 8]; let mut eye = [Row([0.0f32; 2 * EYE]); 8];
        for k in 0..8 { if !x.base.there[k] { continue; } h[k] = self.b0; z.n = 0; z.take(&x.base.mon[k], 0); for &i in &x.ids[k] { if i > 0 { z.i[z.n] = MF as u32 + i as u32; z.v[z.n] = 1.0; z.n += 1; } } add(&mut h[k], &self.w0, &z);
            for v in &mut h[k].0 { *v = v.max(0.0); } z.n = 0; z.take(&h[k].0, 0); add(&mut eye[k], &self.look, &z); }
        let mut sides = [[0.0f32; 2 * M]; 2];
        for k in 0..8 { if !x.base.there[k] { continue; } let (s, a) = (k / 4, k % 4); let mut seen = [0.0f32; 2 * EYE];
            for t in 0..4 { let q = (1 - s) * 4 + t; if !x.base.there[q] { continue; } let mut p = self.bv; for i in 0..EYE { p.0[i] += eye[k].0[i] + eye[q].0[EYE + i]; }
                z.n = 0; z.take(&x.pair[s][a][t], 0); z.take(&x.pair[1 - s][t][a], PF); add(&mut p, &self.v, &z); let o = &mut seen[if t < 2 { 0 } else { EYE }..][..EYE]; for i in 0..EYE { o[i] += p.0[i].max(0.0); } }
            let mut m = self.b1; z.n = 0; z.take(&h[k].0, 0); add(&mut m, &self.w1, &z); z.n = 0; z.take(&seen, D); add(&mut m, &self.w1, &z);
            let o = &mut sides[s][if a < 2 { 0 } else { M }..][..M]; for i in 0..M { o[i] += m.0[i].max(0.0); } }
        let mut part = [Row([0.0f32; 2 * H1]); 2];
        for s in 0..2 { z.n = 0; z.take(&sides[s][..M], 0); add(&mut part[s], &self.side, &z); z.n = 0; z.take(&sides[s][M..], M); z.take(&x.base.side[s], 2 * M); add(&mut part[s], &self.side, &z); }
        let mut f = self.b2; z.n = 0; z.take(&x.base.field, 0); add(&mut f, &self.field, &z);
        let mut out = [0.0f32; 2];
        for us in 0..2 { let mut g = self.b3; let mut t = [0.0f32; H1]; for i in 0..H1 { t[i] = (f.0[i] + part[us].0[i] + part[1 - us].0[H1 + i]).max(0.0); } z.n = 0; z.take(&t[..H1 / 2], 0); z.take(&t[H1 / 2..], H1 / 2); add(&mut g, &self.w3, &z); for i in 0..H2 { out[us] += g.0[i].max(0.0) * self.w4.0[i]; } }
        1.0 / (1.0 + (out[1] - out[0]).exp())
    }
}
impl Judge for Deep { fn value(&self, b: &Battle, c: &Chart) -> f32 { let mut x = Wide::default(); read(b, c, &mut x); self.run(&x) } }
/// Either network, told apart by the size of its file
pub fn judge(file: &str) -> Box<dyn Judge + Send + Sync> { judge_of(&std::fs::read(file).unwrap_or_else(|e| panic!("{file}: {e}"))) }
pub fn judge_of(raw: &[u8]) -> Box<dyn Judge + Send + Sync> { if raw.len() < 200_000 { Box::new(crate::net::Net::load(raw)) } else { Box::new(Deep::load(raw)) } }
/// One network for the search and another for what the predictions see, see `Judge::quick`
pub struct Pair { pub search: Box<dyn Judge + Send + Sync>, pub quick: Box<dyn Judge + Send + Sync> }
impl Judge for Pair { fn value(&self, b: &Battle, c: &Chart) -> f32 { self.search.value(b, c) } fn quick(&self, b: &Battle, c: &Chart) -> f32 { self.quick.value(b, c) } }
