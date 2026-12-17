//! A value network for the evaluation: each Pokémon is described by its own features (HP, status, boosts, stats,
//! types, item and role flags, how hard it hits and is hit by each foe), encoded by a small shared layer, summed per
//! side (all, and the two on the field); a head reads both sides and the field. The output is antisymmetric:
//! logit = g(A, C, F) - g(C, A, F), so swapping the sides gives 1 - value. Trained by `tools/train/train_vnet.py` on
//! `vgen`'s self-play positions.

use super::features::{side_pair, N as LIN_N};
use crate::dex::*;
use crate::ids::ids;
use crate::state::*;
use serde_json::Value;

/// Features of one Pokémon.
pub const MF: usize = 64;
/// Features of one side beyond its Pokémon: its conditions and the linear evaluation's 28 features.
pub const SG: usize = 6 + LIN_N;
/// Features of the field (the same for both sides).
pub const FG: usize = 10;
/// One position, as stored by `vgen`: side 0's Pokémon (4 x MF), side 1's, side 0's SG, side 1's SG, FG.
pub const ROW: usize = 8 * MF + 2 * SG + FG;

fn stage_mult(b: i8) -> f32 {
    if b >= 0 {
        (2 + b as i32) as f32 / 2.0
    } else {
        2.0 / (2 - b as i32) as f32
    }
}

/// Rough damage fraction (of the target's current HP, capped at 1) of `a`'s best attack on `t`: level 50 formula,
/// mid roll, STAB, type chart (no abilities), boosts, burn, spread moves at 0.75.
fn rough_hit(a: &Mon, t: &Mon) -> f32 {
    let d = dex();
    let k = ids();
    let thp = t.hp.max(1) as f32;
    let mut best = 0f32;
    for i in 0..a.nmoves as usize {
        let id = a.moves[i];
        let mv = d.mv(id);
        if mv.is_status() || a.pp[i] == 0 || (id == k.m_fakeout && a.move_actions > 0 && a.active) {
            continue;
        }
        let mut eff = 1f32;
        let mut immune = false;
        for ty in t.types {
            if ty == Type::Typeless {
                continue;
            }
            match d.type_mod(mv.typ, ty) {
                Some(x) => eff *= 2f32.powi(x as i32),
                None => immune = true,
            }
        }
        if immune {
            continue;
        }
        let bp = if mv.base_power == 0 { 60.0 } else { mv.base_power as f32 };
        let (atk, def) = if mv.category == Category::Physical {
            (a.stats[ATK] as f32 * stage_mult(a.boosts[B_ATK]), t.stats[DEF] as f32 * stage_mult(t.boosts[B_DEF]))
        } else {
            (a.stats[SPA] as f32 * stage_mult(a.boosts[B_SPA]), t.stats[SPD] as f32 * stage_mult(t.boosts[B_SPD]))
        };
        let stab = if a.has_type(mv.typ) { 1.5 } else { 1.0 };
        let spread = if mv.target.is_spread() { 0.75 } else { 1.0 };
        let mut dmg = (22.0 * bp * atk / def.max(1.0) / 50.0 + 2.0) * stab * eff * spread * 0.925;
        if a.status == Status::Brn && mv.category == Category::Physical {
            dmg *= 0.5;
        }
        best = best.max(dmg / thp);
    }
    best.min(1.0)
}

fn eff_speed(b: &Battle, s: usize, m: &Mon) -> f32 {
    let mut v = m.stats[SPE] as f32 * stage_mult(m.boosts[B_SPE]);
    if b.sides[s].cond.tailwind > 0 {
        v *= 2.0;
    }
    if m.status == Status::Par {
        v *= 0.5;
    }
    if b.field.trick_room > 0 {
        -v
    } else {
        v
    }
}

fn mon_features(b: &Battle, s: usize, i: usize, out: &mut [f32]) {
    let k = ids();
    let d = dex();
    let side = &b.sides[s];
    let o = 1 - s;
    let m = &side.mons[i];
    if !m.alive() {
        return; // all zeros
    }
    let moves = &m.moves[..m.nmoves as usize];
    let has = |x: MoveId| moves.contains(&x);
    out[0] = 1.0;
    out[1] = m.hp as f32 / m.maxhp.max(1) as f32;
    out[2] = m.active as u8 as f32;
    match m.status {
        Status::Brn => out[3] = 1.0,
        Status::Par => out[4] = 1.0,
        Status::Slp | Status::Frz => out[5] = 1.0,
        Status::Psn | Status::Tox => out[6] = 1.0,
        _ => {}
    }
    for (j, bi) in [B_ATK, B_DEF, B_SPA, B_SPD, B_SPE].iter().enumerate() {
        out[7 + j] = m.boosts[*bi] as f32 / 6.0;
    }
    out[12] = m.maxhp as f32 / 200.0;
    for (j, st) in [ATK, DEF, SPA, SPD, SPE].iter().enumerate() {
        out[13 + j] = m.stats[*st] as f32 / 200.0;
    }
    let my_speed = eff_speed(b, s, m);
    out[18] = my_speed / 200.0;
    let foes: Vec<&Mon> = b.sides[o].mons[..b.sides[o].n as usize].iter().filter(|f| f.alive()).collect();
    let foe_active: Vec<&Mon> = foes.iter().copied().filter(|f| f.active).collect();
    out[19] = foe_active.iter().filter(|f| my_speed > eff_speed(b, o, f)).count() as f32 / 2.0;
    let mut dealt_act = 0f32;
    let mut dealt_sum = 0f32;
    let mut kos = 0f32;
    let mut taken_all = 0f32;
    let mut taken_act = 0f32;
    let mut threats = 0f32;
    for f in &foes {
        let x = rough_hit(m, f);
        dealt_sum += x;
        if x >= 1.0 {
            kos += 1.0;
        }
        if f.active {
            dealt_act = dealt_act.max(x);
        }
        let y = rough_hit(f, m);
        taken_all = taken_all.max(y);
        if f.active {
            taken_act = taken_act.max(y);
        }
        if y >= 1.0 {
            threats += 1.0;
        }
    }
    out[20] = dealt_act;
    out[21] = if foes.is_empty() { 0.0 } else { dealt_sum / foes.len() as f32 };
    out[22] = kos / 4.0;
    out[23] = taken_all;
    out[24] = taken_act;
    out[25] = threats / 4.0;
    out[26] = (m.can_mega.is_some() && !side.mega_used) as u8 as f32;
    out[27] = (m.species != m.base_species) as u8 as f32;
    out[28] = (has(k.m_fakeout) && (!m.active || m.move_actions == 0)) as u8 as f32;
    let prot = [k.m_protect, k.m_detect, k.m_spikyshield, k.m_kingsshield, k.m_banefulbunker, k.m_silktrap, k.m_burningbulwark];
    out[29] = moves.iter().any(|x| prot.contains(x)) as u8 as f32;
    out[30] = (m.vol.stall_counter > 1) as u8 as f32;
    out[31] = has(k.m_tailwind) as u8 as f32;
    out[32] = has(k.m_trickroom) as u8 as f32;
    out[33] = (has(k.m_followme) || has(k.m_ragepowder)) as u8 as f32;
    out[34] = (m.ability == k.a_intimidate) as u8 as f32;
    out[35] = moves.iter().any(|&x| x != k.m_fakeout && d.mv(x).priority > 0 && !d.mv(x).is_status()) as u8 as f32;
    out[36] = moves.iter().any(|&x| d.mv(x).target.is_spread() && !d.mv(x).is_status()) as u8 as f32;
    out[37] = (has(k.m_helpinghand) || has(k.m_wideguard) || has(k.m_quickguard)) as u8 as f32;
    out[38] = (m.item == k.i_focussash && m.hp == m.maxhp) as u8 as f32;
    out[39] = (m.item != NO_ITEM && d.item(m.item).name.ends_with("Berry")) as u8 as f32;
    out[40] = (m.item == k.i_choicescarf || d.item(m.item).name.starts_with("Choice")) as u8 as f32;
    out[41] = (m.item == NO_ITEM) as u8 as f32;
    out[42] = (m.vol.choice_lock.is_some() || m.vol.encore_turns > 0 || m.vol.taunt_turns > 0) as u8 as f32;
    out[43] = (m.vol.substitute > 0) as u8 as f32;
    out[44] = (m.vol.confusion > 0) as u8 as f32;
    out[45] = (moves.iter().any(|&x| d.mv(x).heal.is_some() || d.mv(x).drain.is_some())) as u8 as f32;
    for ty in m.types {
        let t = ty as usize;
        if t < 18 {
            out[46 + t] = 1.0;
        }
    }
}

fn side_global(b: &Battle, s: usize, lin: &[f32; LIN_N], out: &mut [f32]) {
    let c = &b.sides[s].cond;
    out[0] = c.tailwind as f32 / 4.0;
    out[1] = c.reflect as f32 / 5.0;
    out[2] = c.light_screen as f32 / 5.0;
    out[3] = c.aurora_veil as f32 / 5.0;
    out[4] = b.sides[s].mega_used as u8 as f32;
    out[5] = b.sides[s].mons[..b.sides[s].n as usize].iter().filter(|m| m.alive()).count() as f32 / 4.0;
    out[6..6 + LIN_N].copy_from_slice(lin);
}

/// The position as the network reads it (`ROW` floats, see `ROW`).
pub fn encode(b: &Battle, out: &mut [f32]) {
    out[..ROW].fill(0.0);
    for s in 0..2 {
        for i in 0..(b.sides[s].n as usize).min(4) {
            let at = (s * 4 + i) * MF;
            mon_features(b, s, i, &mut out[at..at + MF]);
        }
    }
    let (la, lc) = side_pair(b);
    side_global(b, 0, &la, &mut out[8 * MF..8 * MF + SG]);
    side_global(b, 1, &lc, &mut out[8 * MF + SG..8 * MF + 2 * SG]);
    let f = &mut out[8 * MF + 2 * SG..ROW];
    match b.field.weather {
        Weather::Sun => f[0] = 1.0,
        Weather::Rain => f[1] = 1.0,
        Weather::Sand => f[2] = 1.0,
        Weather::Snow => f[3] = 1.0,
        Weather::None => {}
    }
    match b.field.terrain {
        Terrain::Electric => f[4] = 1.0,
        Terrain::Grassy => f[5] = 1.0,
        Terrain::Misty => f[6] = 1.0,
        Terrain::Psychic => f[7] = 1.0,
        Terrain::None => {}
    }
    f[8] = b.field.trick_room as f32 / 5.0;
    f[9] = (b.turn as f32 / 20.0).min(1.5);
}

/// The network's weights (`train_vnet.py`'s JSON).
pub struct VNet {
    h1: usize,
    h2: usize,
    mean: Vec<f32>,
    std: Vec<f32>,
    /// MF x h1, row-major
    w1: Vec<f32>,
    b1: Vec<f32>,
    /// (4 h1 + 2 SG + FG) x h2
    w2: Vec<f32>,
    b2: Vec<f32>,
    v: Vec<f32>,
}

impl VNet {
    pub fn from_json(v: &Value) -> Option<VNet> {
        let f = |k: &str| -> Option<Vec<f32>> {
            let mut out = vec![];
            for x in v.get(k)?.as_array()? {
                match x.as_array() {
                    Some(row) => out.extend(row.iter().map(|y| y.as_f64().unwrap_or(0.0) as f32)),
                    None => out.push(x.as_f64()? as f32),
                }
            }
            Some(out)
        };
        let n = VNet {
            h1: v.get("h1")?.as_u64()? as usize,
            h2: v.get("h2")?.as_u64()? as usize,
            mean: f("mean")?,
            std: f("std")?,
            w1: f("w1")?,
            b1: f("b1")?,
            w2: f("w2")?,
            b2: f("b2")?,
            v: f("v")?,
        };
        let ok = n.mean.len() == ROW
            && n.std.len() == ROW
            && n.w1.len() == MF * n.h1
            && n.b1.len() == n.h1
            && n.w2.len() == (4 * n.h1 + 2 * SG + FG) * n.h2
            && n.b2.len() == n.h2
            && n.v.len() == n.h2;
        ok.then_some(n)
    }

    /// Per side: [sum of the encoded Pokémon, sum of the encoded active ones], 2 h1 each.
    fn sides(&self, x: &[f32]) -> [Vec<f32>; 2] {
        let h1 = self.h1;
        let mut out = [vec![0f32; 2 * h1], vec![0f32; 2 * h1]];
        let mut hid = vec![0f32; h1];
        for s in 0..2 {
            for i in 0..4 {
                let at = (s * 4 + i) * MF;
                if x[at] == 0.0 {
                    continue; // fainted or absent: encodes as nothing
                }
                hid.copy_from_slice(&self.b1);
                for j in 0..MF {
                    let z = (x[at + j] - self.mean[at + j]) / self.std[at + j];
                    if z == 0.0 {
                        continue;
                    }
                    let row = &self.w1[j * h1..(j + 1) * h1];
                    for k in 0..h1 {
                        hid[k] += row[k] * z;
                    }
                }
                let active = x[at + 2] > 0.5;
                for k in 0..h1 {
                    let r = hid[k].max(0.0);
                    out[s][k] += r;
                    if active {
                        out[s][h1 + k] += r;
                    }
                }
            }
        }
        out
    }

    fn head(&self, a: &[f32], c: &[f32], ga: &[f32], gc: &[f32], f: &[f32]) -> f32 {
        let h2 = self.h2;
        let mut acc = self.b2.clone();
        let mut add = |z: f32, row: usize| {
            if z != 0.0 {
                let r = &self.w2[row * h2..(row + 1) * h2];
                for k in 0..h2 {
                    acc[k] += r[k] * z;
                }
            }
        };
        let mut row = 0;
        for &z in a.iter().chain(c.iter()) {
            add(z, row);
            row += 1;
        }
        // both sides' features are standardized with the same statistics (stored in side 0's place), as in training
        for blk in [ga, gc] {
            for (j, &z) in blk.iter().enumerate() {
                let at = 8 * MF + j;
                add((z - self.mean[at]) / self.std[at], row);
                row += 1;
            }
        }
        for (j, &z) in f.iter().enumerate() {
            let at = 8 * MF + 2 * SG + j;
            add((z - self.mean[at]) / self.std[at], row);
            row += 1;
        }
        acc.iter().zip(&self.v).map(|(a, v)| a.max(0.0) * v).sum()
    }

    /// Win probability for side 0 of an encoded position.
    pub fn value_encoded(&self, x: &[f32]) -> f32 {
        let [a, c] = self.sides(x);
        let ga = &x[8 * MF..8 * MF + SG];
        let gc = &x[8 * MF + SG..8 * MF + 2 * SG];
        let f = &x[8 * MF + 2 * SG..ROW];
        let logit = self.head(&a, &c, ga, gc, f) - self.head(&c, &a, gc, ga, f);
        1.0 / (1.0 + (-logit).exp())
    }

    pub fn value(&self, b: &Battle) -> f32 {
        let mut x = [0f32; ROW];
        encode(b, &mut x);
        self.value_encoded(&x)
    }
}
