//! Training records: a position as the network sees it, with what the search and the game's end said of it.
//! One fixed-size record a position (`train/model.py`, `REC`), half-precision floats for the features.
use crate::feat::*;
use std::io::Write;

pub const MAXO: usize = 28;
pub const SIZE: usize = 5900 + 4 * MAXO * (OF - 16) * 2;

pub fn half(x: f32) -> u16 {
    let b = x.to_bits();
    let (sign, exp, man) = ((b >> 16) & 0x8000, ((b >> 23) & 0xff) as i32 - 127 + 15, b & 0x7f_ffff);
    if exp >= 31 { return (sign | 0x7c00) as u16; }
    if exp <= 0 { if exp < -10 { return sign as u16; } let m = (man | 0x80_0000) >> (1 - exp); return (sign | ((m + 0x1000) >> 13)) as u16; }
    (sign + (((exp as u32) << 10) | (man >> 13)) + ((man >> 12) & 1)) as u16
}

pub struct Target<'a> {
    /// Target chance of each option of the four slots (in the order of `Feat::opt`); a side without a searched strategy has `pol` false.
    pub op: [&'a [f32]; 4],
    pub pol: [bool; 2],
    /// The viewer's result (1, 0, 0.5), the search's value for the viewer, and the three side targets.
    pub z: f32,
    pub v: f32,
    pub aux: [f32; 3],
    pub turn: u8,
}

pub fn write(f: &Feat, t: &Target, out: &mut Vec<u8>) {
    let start = out.len();
    let h = |out: &mut Vec<u8>, x: f32| out.extend_from_slice(&half(x).to_le_bytes());
    for tok in 0..8 { for q in 0..F { h(out, f.x[tok][q]) } }
    for q in 0..G { h(out, f.g[q]) }
    for tok in 0..8 { for q in 0..7 { out.extend_from_slice(&f.ids[tok][q].to_le_bytes()) } }
    for s in 0..4 { out.push(f.opt[s].len().min(MAXO) as u8) }
    for s in 0..4 { for i in 0..MAXO { out.extend_from_slice(&f.opt[s].get(i).map_or(0u16, |e| e.mv).to_le_bytes()) } }
    for s in 0..4 { for i in 0..MAXO { out.push(f.opt[s].get(i).map_or(FIELD, |e| e.tgt)) } }
    for s in 0..4 { for i in 0..MAXO { for q in 0..OF { h(out, f.opt[s].get(i).map_or(0.0, |e| e.f[q])) } } }
    for s in 0..4 { for i in 0..MAXO { h(out, t.op[s].get(i).copied().unwrap_or(0.0)) } }
    out.write_all(&t.z.to_le_bytes()).unwrap();
    out.write_all(&t.v.to_le_bytes()).unwrap();
    for a in t.aux { out.write_all(&a.to_le_bytes()).unwrap() }
    out.push(t.turn);
    out.push(t.pol[0] as u8); out.push(t.pol[1] as u8); out.push(0);
    debug_assert_eq!(out.len() - start, SIZE);
}

/// A side's strategy over its joint choices as chances of each slot's options.
pub fn marginals(f: &Feat, s: usize, mix: &[(vgc::sim::choice::Choice, f32)]) -> [Vec<f32>; 2] {
    let sl = f.slots(s);
    let mut o = [vec![0f32; f.opt[sl[0]].len()], vec![0f32; f.opt[sl[1]].len()]];
    for (c, p) in mix { for q in 0..2 { if let Some(i) = f.opt[sl[q]].iter().position(|e| e.c == c.slots[q]) { o[q][i] += p } } }
    o
}
