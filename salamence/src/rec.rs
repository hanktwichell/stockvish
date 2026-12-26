//! Training records: one position with both sides' options, as small integers. `salamence/train/data.py` reads them.
use crate::enc::*;
use std::io::Write;
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::state::*;

pub const MAXO: usize = 28;
pub const MAXT: usize = 24;
/// Bytes of a record.
pub const SIZE: usize = 8 * (7 * 2 + NS + ND) + 2 * NF + 2 * 2 * MAXO * (NO + 3) + 2 * MAXT * 4 + 2 * MAXO / 2 * 0 + 2 * 4 * 4 + 32;

#[inline]
fn q(x: f32) -> u8 { (x * 64.0).round().clamp(-127.0, 127.0) as i8 as u8 }

pub struct Target<'a> {
    /// Per side: the mix over joint choices, or None. A choice with only one slot known has weight on every choice
    /// that fits it (`partial`).
    pub mix: [Option<&'a [(Choice, f32)]>; 2],
    /// The known option of each slot when only single slots are known.
    pub single: [[Option<SlotChoice>; 2]; 2],
    pub value: f32,
    pub outcome: f32,
    pub group: u32,
    pub turn: u8,
    pub weight: f32,
    /// Which Pokémon (by place) are standing at the end of the game; 255 unknown.
    pub alive: [u8; 8],
}

/// Bytes of a record without choices: the position and the tail of a full one.
pub const LITE: usize = 8 * (7 * 2 + NS + ND) + 2 * NF + 34;

/// A record that teaches the win chance alone, five times smaller: as `write`, without options and mixes.
pub fn write_lite(b: &Battle, t: &Target, w: &mut impl Write) -> std::io::Result<()> {
    let mut cards: Cards<()> = Cards::new();
    let s = snap(b, &mut cards, |_| ());
    let mut o: Vec<u8> = Vec::with_capacity(LITE);
    head(b, &s, &mut o);
    o.extend([0; 4]); o.extend([255; 4]);
    tail(b, t, &mut o);
    assert!(o.len() == LITE);
    w.write_all(&o)
}

fn head(b: &Battle, s: &Snap, o: &mut Vec<u8>) {
    for sd in 0..2 { for i in 0..4 { let v: [u16; 7] = if s.at[sd][i] == EMPTY { [0; 7] } else { let m = &b.sides[sd].mons[s.at[sd][i] as usize]; let mut x = [m.species + 1, m.item, m.ability, 0, 0, 0, 0]; for k in 0..m.nmoves as usize { x[3 + k] = m.moves[k] + 1 } x }; for x in v { o.extend(x.to_le_bytes()) } } }
    for sd in 0..2 { for i in 0..4 { let mut f = [0.0; NS]; if s.at[sd][i] != EMPTY { static_feats(&b.sides[sd].mons[s.at[sd][i] as usize], &mut f) } o.extend(f.map(q)); } }
    for sd in 0..2 { for i in 0..4 { o.extend(s.dynf[sd][i].map(q)) } }
    for sd in 0..2 { let mut f = [0.0; NF]; field_feats(b, sd, &mut f); o.extend(f.map(q)); }
}

fn tail(b: &Battle, t: &Target, o: &mut Vec<u8>) {
    o.extend(t.alive);
    o.extend(t.value.to_le_bytes()); o.extend(t.outcome.to_le_bytes()); o.extend(t.weight.to_le_bytes()); o.extend(t.group.to_le_bytes());
    o.push(t.turn); o.push((b.request == RequestKind::Switch) as u8);
}

/// Layout: ids u16 [8][7], static i8 [8][NS], dyn i8 [8][ND], field i8 [2][NF], then per side: per slot MAXO options
/// × (NO i8, move u16, target u8), then per side MAXT × (slot0 u8, slot1 u8, weight u16), per side 4 × ... , tail.
pub fn write(b: &Battle, t: &Target, w: &mut impl Write) -> std::io::Result<bool> {
    let mut cards: Cards<()> = Cards::new();
    let s = snap(b, &mut cards, |_| ());
    let mut o: Vec<u8> = Vec::with_capacity(SIZE);
    head(b, &s, &mut o);
    let mut nopt = [[0u8; 2]; 2];
    let mut known = [[255u8; 2]; 2];
    let mut opts: [[Vec<SlotChoice>; 2]; 2] = Default::default();
    for sd in 0..2 {
        let ch = b.legal_choices(sd, false);
        for c in &ch { for k in 0..2 { if !opts[sd][k].contains(&c.slots[k]) { opts[sd][k].push(c.slots[k]) } } }
        for k in 0..2 {
            let l = &opts[sd][k];
            if l.len() > MAXO { return Ok(false); }
            nopt[sd][k] = l.len() as u8;
            for j in 0..MAXO {
                let mut f = [0.0; NO]; let (mut mv, mut tp) = (0u16, 255u8);
                if j < l.len() { let r = option_feats(b, &s, &cards, sd, k, &l[j], &mut f); mv = if f[0] > 0.0 { r.0 + 1 } else { 0 }; tp = r.1; }
                o.extend(f.map(q)); o.extend(mv.to_le_bytes()); o.push(tp);
            }
            if let Some(x) = t.single[sd][k] { if let Some(j) = l.iter().position(|y| *y == x) { known[sd][k] = j as u8 } }
        }
    }
    for sd in 0..2 {
        let mut rows: Vec<(u8, u8, f32)> = vec![];
        if let Some(m) = t.mix[sd] { for (c, p) in m { let i = [0, 1].map(|k| opts[sd][k].iter().position(|x| *x == c.slots[k])); if let [Some(x), Some(y)] = i { rows.push((x as u8, y as u8, *p)) } } }
        rows.sort_by(|a, b| b.2.total_cmp(&a.2)); rows.truncate(MAXT);
        let tot: f32 = rows.iter().map(|x| x.2).sum();
        for j in 0..MAXT { let r = rows.get(j).copied().unwrap_or((0, 0, 0.0)); o.push(r.0); o.push(r.1); o.extend(((r.2 / tot.max(1e-6) * 65535.0) as u16).to_le_bytes()); }
    }
    // tail
    for sd in 0..2 { o.extend(nopt[sd]); }
    for sd in 0..2 { o.extend(known[sd]); }
    tail(b, t, &mut o);
    // bits: slots whose switches clash or megas clash are worked out in training from the options themselves
    while o.len() < SIZE { o.push(0) }
    assert!(o.len() == SIZE, "record of {} bytes, not {}", o.len(), SIZE);
    w.write_all(&o)?;
    Ok(true)
}
