//! A value network for the evaluation: each Pokémon is described by its own features (HP, status, boosts, stats,
//! types, item and role flags, how hard it hits and is hit by each foe), encoded by a small shared layer, summed per
//! side (all, and the two on the field); a head reads both sides and the field. The output is antisymmetric:
//! logit = g(A, C, F) - g(C, A, F), so swapping the sides gives 1 - value. Trained by `tools/train/train_vnet.py` on
//! `vgen`'s self-play positions.

use super::features::{side_pair, N as LIN_N};
use super::matchup::Matchup;
use crate::dex::*;
use crate::ids::ids;
use crate::state::*;
use serde_json::Value;

/// Features of one Pokémon.
pub const MF: usize = 72;
/// The first encoding's: its networks' weights for the rest are zeros.
pub const MF_V1: usize = 64;

/// How a position is written down. V1's Speeds and damage leave out items, abilities, weather, terrain and screens
/// (`rough_hit`, `eff_speed`); V2 takes them from `matchup::estimate` and adds eight features. A network says which
/// one it was trained on (`"enc": 2`; without it, V1).
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Enc {
    V1,
    V2,
}
/// Features of one side beyond its Pokémon: its conditions and the linear evaluation's 28 features.
pub const SG: usize = 6 + LIN_N;
/// Features of the field (the same for both sides): the weather and terrain, Trick Room's turns, the turn, and
/// (since Dec 20) the weather's and the terrain's turns left. Networks trained before those two (FG_OLD) still load:
/// they get zero weights for them, so they evaluate as they did.
pub const FG: usize = 12;
pub const FG_OLD: usize = 10;
/// One position, as stored by `vgen`: side 0's Pokémon (4 x MF), side 1's, side 0's SG, side 1's SG, FG.
pub const ROW: usize = 8 * MF + 2 * SG + FG;
/// Who each Pokémon is, beside the features (since Dec 22): species, item, ability and four moves, by dex number plus
/// one (0: none), for side 0's four and side 1's. Data files hold them after the ROW features.
pub const MON_IDS: usize = 7;
pub const IDS: usize = 8 * MON_IDS;
/// A position in a data file.
pub const XROW: usize = ROW + IDS;
/// The random formats play all six: each side's fifth and sixth Pokémon (side 0's two, then side 1's) come after
/// everything else, so a position of four a side is written as it always was. Networks add up a side's Pokémon, so the
/// same weights read both.
pub const MORE: usize = 4;
/// A position of six a side in a data file: `XROW`, then the last Pokémon's features, then their IDs.
pub const XROW6: usize = XROW + MORE * (MF + MON_IDS);

/// Where the features of side `s`'s Pokémon `i` start, `more` being where the fifth and sixth's do.
#[inline(always)]
fn mon_at(s: usize, i: usize, size: usize, more: usize) -> usize {
    if i < 4 {
        (s * 4 + i) * size
    } else {
        more + (s * 2 + i - 4) * size
    }
}

fn stage_mult(b: i8) -> f32 {
    if b >= 0 {
        (2 + b as i32) as f32 / 2.0
    } else {
        2.0 / (2 - b as i32) as f32
    }
}

/// Rough damage fraction (of the target's current HP, capped at 1) of `a`'s best attack on `t`: the level's formula,
/// mid roll, STAB, type chart (no abilities), boosts, burn, spread moves at 0.75.
pub fn rough_hit(a: &Mon, t: &Mon) -> f32 {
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
        let mut dmg = ((2 * a.level as u32 / 5 + 2) as f32 * bp * atk / def.max(1.0) / 50.0 + 2.0) * stab * eff * spread * 0.925;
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

/// One Pokémon's features, from the estimates `mu`.
fn mon_features(b: &Battle, s: usize, i: usize, mu: &Matchup, enc: Enc, out: &mut [f32]) {
    let hit = &mu.hit;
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
    let my_speed = mu.speed[s][i];
    out[18] = my_speed / 200.0;
    let on = b.sides[o].n as usize;
    let mut foe_alive = 0f32;
    let mut faster = 0f32;
    let mut dealt_act = 0f32;
    let mut dealt_sum = 0f32;
    let mut kos = 0f32;
    let mut taken_all = 0f32;
    let mut taken_act = 0f32;
    let mut threats = 0f32;
    for j in 0..on {
        let f = &b.sides[o].mons[j];
        if !f.alive() {
            continue;
        }
        foe_alive += 1.0;
        if f.active && my_speed > mu.speed[o][j] {
            faster += 1.0;
        }
        let x = hit[s][i][j];
        dealt_sum += x;
        if x >= 1.0 {
            kos += 1.0;
        }
        if f.active {
            dealt_act = dealt_act.max(x);
        }
        let y = hit[o][j][i];
        taken_all = taken_all.max(y);
        if f.active {
            taken_act = taken_act.max(y);
        }
        if y >= 1.0 {
            threats += 1.0;
        }
    }
    out[19] = faster / 2.0;
    out[20] = dealt_act;
    out[21] = if foe_alive == 0.0 { 0.0 } else { dealt_sum / foe_alive };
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
    if enc == Enc::V1 {
        return;
    }
    // V2: who falls first against the foes on the field, and what the end of the turn brings
    let (mut first, mut loses, mut taken, mut taken_first, mut weakest, mut prio) = (0f32, 0f32, 0f32, 0f32, 1f32, 0f32);
    let mut foes = 0;
    for j in 0..on {
        let f = &b.sides[o].mons[j];
        if !f.alive() || !f.active {
            continue;
        }
        foes += 1;
        let (x, y) = (hit[s][i][j], hit[o][j][i]);
        let (px, py) = (mu.prio[s][i][j], mu.prio[o][j][i]);
        let faster = my_speed > mu.speed[o][j];
        let slower = my_speed < mu.speed[o][j];
        if px >= 1.0 || (x >= 1.0 && faster) {
            first += 1.0;
        }
        if py >= 1.0 || (y >= 1.0 && slower) {
            loses += 1.0;
        }
        taken += y;
        taken_first += if slower { y } else { py };
        weakest = weakest.min(x);
        prio = prio.max(px);
    }
    out[64] = first / 2.0;
    out[65] = loses / 2.0;
    out[66] = taken / 2.0;
    out[67] = if foes > 1 { weakest } else { 0.0 };
    out[68] = prio;
    out[69] = residual(b, s, m) * 4.0;
    out[70] = (m.vol.yawn > 0 || m.vol.perish > 0 || m.vol.recharge || m.vol.disable_turns > 0 || m.vol.leech_seed.is_some()) as u8 as f32;
    out[71] = (taken_first >= 1.0) as u8 as f32;
}

/// The end of the turn's HP change, as a share of the maximum.
fn residual(b: &Battle, s: usize, m: &Mon) -> f32 {
    let k = ids();
    let _ = s;
    let ab = if m.vol.ability_suppressed { NO_ABILITY } else { m.ability };
    let mut r = 0f32;
    if m.item == k.i_leftovers || (m.item == k.i_blacksludge && m.has_type(Type::Poison)) {
        r += 1.0 / 16.0;
    }
    if b.field.terrain == Terrain::Grassy && !m.has_type(Type::Flying) && ab != k.a_levitate && ab != k.a_eelevate {
        r += 1.0 / 16.0;
    }
    if ab == k.a_magicguard {
        return r;
    }
    match m.status {
        Status::Brn => r -= 1.0 / 16.0,
        Status::Psn | Status::Tox if ab == k.a_poisonheal => r += 1.0 / 8.0,
        Status::Psn => r -= 1.0 / 8.0,
        Status::Tox => r -= (m.status_turns as f32 + 1.0).min(15.0) / 16.0,
        _ => {}
    }
    if b.field.weather == Weather::Sand
        && !(m.has_type(Type::Rock) || m.has_type(Type::Ground) || m.has_type(Type::Steel))
        && ![k.a_sandrush, k.a_sandforce, k.a_sandveil, k.a_overcoat].contains(&ab)
        && m.item != k.i_safetygoggles
    {
        r -= 1.0 / 16.0;
    }
    if m.vol.leech_seed.is_some() || m.vol.salt_cure {
        r -= 1.0 / 8.0;
    }
    r.max(-0.5)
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

/// V1's estimates.
fn rough(b: &Battle) -> Matchup {
    let mut mu = Matchup::default();
    for s in 0..2 {
        for i in 0..b.sides[s].n as usize {
            let m = &b.sides[s].mons[i];
            if !m.alive() {
                continue;
            }
            mu.speed[s][i] = eff_speed(b, s, m);
            for j in 0..b.sides[1 - s].n as usize {
                let f = &b.sides[1 - s].mons[j];
                if f.alive() {
                    mu.hit[s][i][j] = rough_hit(m, f);
                }
            }
        }
    }
    mu
}

/// The linear evaluation's features of the active matchup (faster pairs, pressure, KO threats, fast KO threats),
/// from V2's estimates.
fn matchup_features(b: &Battle, mu: &Matchup, s: usize, lin: &mut [f32; LIN_N]) {
    let o = 1 - s;
    lin[14..18].fill(0.0);
    for i in 0..b.sides[s].n as usize {
        let m = &b.sides[s].mons[i];
        if !m.alive() || !m.active {
            continue;
        }
        for j in 0..b.sides[o].n as usize {
            let f = &b.sides[o].mons[j];
            if !f.alive() || !f.active {
                continue;
            }
            let faster = mu.speed[s][i] > mu.speed[o][j];
            let x = mu.hit[s][i][j];
            lin[14] += faster as u8 as f32;
            lin[15] += x;
            lin[16] += (x >= 1.0) as u8 as f32;
            lin[17] += ((x >= 1.0 && faster) || mu.prio[s][i][j] >= 1.0) as u8 as f32;
        }
    }
}

/// The position as a network of that encoding reads it (`ROW` floats, see `ROW`).
pub fn encode(b: &Battle, enc: Enc, out: &mut [f32]) {
    encode_with(b, enc, out, &mut []);
}

/// `encode`, and the fifth and sixth Pokémon in `more` (`MORE * MF` floats; empty: left out).
fn encode_with(b: &Battle, enc: Enc, out: &mut [f32], more: &mut [f32]) {
    out[..ROW].fill(0.0);
    more.fill(0.0);
    let mu = match enc {
        Enc::V1 => rough(b),
        Enc::V2 => super::matchup::estimate(b),
    };
    for s in 0..2 {
        for i in 0..(b.sides[s].n as usize).min(4) {
            let at = (s * 4 + i) * MF;
            mon_features(b, s, i, &mu, enc, &mut out[at..at + MF]);
        }
        for i in 4..if more.is_empty() { 4 } else { b.sides[s].n as usize } {
            let at = mon_at(s, i, MF, 0);
            mon_features(b, s, i, &mu, enc, &mut more[at..at + MF]);
        }
    }
    let (mut la, mut lc) = side_pair(b);
    if enc == Enc::V2 {
        matchup_features(b, &mu, 0, &mut la);
        matchup_features(b, &mu, 1, &mut lc);
    }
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
    if b.field.weather != Weather::None {
        f[10] = b.field.weather_turns as f32 / 5.0;
    }
    if b.field.terrain != Terrain::None {
        f[11] = b.field.terrain_turns as f32 / 5.0;
    }
}

/// The Pokémon's IDs (`IDS`), for networks with embeddings.
pub fn encode_ids(b: &Battle, out: &mut [u16; IDS]) {
    let mut all = [0u16; IDS + MORE * MON_IDS];
    encode_ids6(b, &mut all);
    out.copy_from_slice(&all[..IDS]);
}

/// The same with the fifth and sixth Pokémon's after them.
fn encode_ids6(b: &Battle, out: &mut [u16; IDS + MORE * MON_IDS]) {
    out.fill(0);
    for s in 0..2 {
        for i in 0..b.sides[s].n as usize {
            let m = &b.sides[s].mons[i];
            if !m.alive() {
                continue;
            }
            let at = mon_at(s, i, MON_IDS, IDS);
            let o = &mut out[at..at + MON_IDS];
            o[0] = m.species + 1;
            o[1] = if m.item == NO_ITEM { 0 } else { m.item + 1 };
            o[2] = if m.ability == NO_ABILITY { 0 } else { m.ability + 1 };
            for k in 0..(m.nmoves as usize).min(4) {
                o[3 + k] = m.moves[k] + 1;
            }
        }
    }
}

/// A position for a data file: the features, then the IDs (`XROW` floats).
pub fn encode_full(b: &Battle, enc: Enc, out: &mut [f32]) {
    encode(b, enc, out);
    let mut ids = [0u16; IDS];
    encode_ids(b, &mut ids);
    for (o, x) in out[ROW..XROW].iter_mut().zip(ids) {
        *o = x as f32;
    }
}

/// A position of up to six a side for a data file (`XROW6` floats).
pub fn encode_full6(b: &Battle, enc: Enc, out: &mut [f32]) {
    let (head, more) = out[..XROW6].split_at_mut(XROW);
    let (more, more_ids) = more.split_at_mut(MORE * MF);
    encode_with(b, enc, head, more);
    let mut ids = [0u16; IDS + MORE * MON_IDS];
    encode_ids6(b, &mut ids);
    for (o, x) in head[ROW..].iter_mut().chain(more_ids).zip(ids) {
        *o = x as f32;
    }
}

/// Rows as bytes for a data file: f32s, or f16s where the file's name ends in `.f16` (half the space; every feature is
/// small and every ID is below 2,048, so nothing that matters is lost).
pub fn row_bytes(x: &[f32], half: bool) -> Vec<u8> {
    if !half {
        return x.iter().flat_map(|v| v.to_le_bytes()).collect();
    }
    x.iter().flat_map(|&v| to_f16(v).to_le_bytes()).collect()
}

fn to_f16(v: f32) -> u16 {
    if v.is_nan() {
        return 0x7E00;
    }
    let b = v.to_bits();
    let sign = ((b >> 16) & 0x8000) as u16;
    let a = v.abs();
    if a < 6.2e-5 {
        return sign | (a * 16_777_216.0).round() as u16; // subnormal steps of 2^-24
    }
    let r = (b & 0x7FFF_FFFF) + 0x1000; // round the 13 bits dropped, half up
    let e = (r >> 23) as i32 - 112;
    if e >= 31 {
        return sign | 0x7BFF;
    }
    sign | ((e as u16) << 10) | ((r >> 13) & 0x3FF) as u16
}

#[test]
fn f16_round_trip() {
    let back = |h: u16| {
        let (s, e, m) = (if h & 0x8000 != 0 { -1f32 } else { 1.0 }, (h >> 10 & 31) as i32, (h & 1023) as f32);
        s * if e == 0 { m * 2f32.powi(-24) } else { (1.0 + m / 1024.0) * 2f32.powi(e - 15) }
    };
    for v in [0.0f32, 1.0, -1.0, 0.5, 0.1, -3.3, 1387.0, 2047.0, 0.0625, 1e-5, 0.9999] {
        assert!((back(to_f16(v)) - v).abs() <= v.abs() * 0.0006 + 1e-7, "{v} {}", back(to_f16(v)));
    }
}

/// Hidden sizes (the trainer's defaults; other sizes are refused).
pub const H1: usize = 32;
pub const H2: usize = 64;

/// The network's weights (`train_vnet.py`'s JSON).
pub struct VNet {
    enc: Enc,
    /// Embeddings by species, item, ability and move (`encode_ids`), added to a Pokémon's encoding.
    ids: Option<[Vec<[f32; H1]>; 4]>,
    w1c: Vec<[f32; H1]>,
    b1c: [f32; H1],
    w2c: Vec<[f32; H2]>,
    b2c: [f32; H2],
    vc: [f32; H2],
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
        let ids = match v.get("ids") {
            None => None,
            Some(t) => {
                let table = |k: &str| -> Option<Vec<[f32; H1]>> {
                    t.get(k)?
                        .as_array()?
                        .iter()
                        .map(|row| {
                            let r = row.as_array()?;
                            let mut o = [0f32; H1];
                            if r.is_empty() {
                                return Some(o); // never seen in training
                            }
                            if r.len() != H1 {
                                return None;
                            }
                            for (o, x) in o.iter_mut().zip(r) {
                                *o = x.as_f64()? as f32;
                            }
                            Some(o)
                        })
                        .collect()
                };
                Some([table("species")?, table("items")?, table("abilities")?, table("moves")?])
            }
        };
        let n = VNet {
            ids,
            enc: if v.get("enc").and_then(|x| x.as_u64()) == Some(2) { Enc::V2 } else { Enc::V1 },
            w1c: vec![],
            b1c: [0.0; H1],
            w2c: vec![],
            b2c: [0.0; H2],
            vc: [0.0; H2],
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
        let mut n = n;
        // V1's networks: nothing for the features added since
        let old_row = 8 * MF_V1 + 2 * SG;
        if n.w1.len() == MF_V1 * n.h1 && (n.mean.len() == old_row + FG || n.mean.len() == old_row + FG_OLD) && n.std.len() == n.mean.len() {
            n.w1.extend(std::iter::repeat(0.0).take((MF - MF_V1) * n.h1));
            let widen = |v: &[f32], pad: f32| -> Vec<f32> {
                let mut w = vec![];
                for c in v[..8 * MF_V1].chunks(MF_V1) {
                    w.extend_from_slice(c);
                    w.extend(std::iter::repeat(pad).take(MF - MF_V1));
                }
                w.extend_from_slice(&v[8 * MF_V1..]);
                w
            };
            n.mean = widen(&n.mean, 0.0);
            n.std = widen(&n.std, 1.0);
        }
        let new = FG - FG_OLD;
        if n.mean.len() == ROW - new && n.std.len() == ROW - new && n.w2.len() == (4 * n.h1 + 2 * SG + FG_OLD) * n.h2 {
            n.mean.extend(std::iter::repeat(0.0).take(new));
            n.std.extend(std::iter::repeat(1.0).take(new));
            n.w2.extend(std::iter::repeat(0.0).take(new * n.h2));
        }
        let ok = n.mean.len() == ROW
            && n.std.len() == ROW
            && n.w1.len() == MF * n.h1
            && n.b1.len() == n.h1
            && n.w2.len() == (4 * n.h1 + 2 * SG + FG) * n.h2
            && n.b2.len() == n.h2
            && n.v.len() == n.h2;
        if !ok || n.h1 != H1 || n.h2 != H2 {
            return None;
        }
        Some(n.folded())
    }

    /// Folds the input standardization into the first layers, so inputs are read raw and zeros can be skipped:
    /// w' = w / std, b' = b - sum(w * mean / std). Afterwards mean = 0 and std = 1.
    fn folded(mut self) -> VNet {
        let (h1, h2) = (self.h1, self.h2);
        for j in 0..MF {
            let (m, sd) = (self.mean[j], self.std[j]);
            for k in 0..h1 {
                let w = self.w1[j * h1 + k] / sd;
                self.w1[j * h1 + k] = w;
                self.b1[k] -= w * m;
            }
        }
        // head rows: 4 h1 side sums (raw), then side 0's SG, side 1's SG (side 0's statistics), then FG
        let stat_of_row = |r: usize| -> Option<usize> {
            if r < 4 * h1 {
                None
            } else if r < 4 * h1 + 2 * SG {
                Some(8 * MF + (r - 4 * h1) % SG)
            } else {
                Some(8 * MF + 2 * SG + (r - 4 * h1 - 2 * SG))
            }
        };
        for r in 0..4 * h1 + 2 * SG + FG {
            if let Some(at) = stat_of_row(r) {
                let (m, sd) = (self.mean[at], self.std[at]);
                for k in 0..h2 {
                    let w = self.w2[r * h2 + k] / sd;
                    self.w2[r * h2 + k] = w;
                    self.b2[k] -= w * m;
                }
            }
        }
        self.mean.iter_mut().for_each(|x| *x = 0.0);
        self.std.iter_mut().for_each(|x| *x = 1.0);
        self.w1c = self.w1.chunks(H1).map(|c| c.try_into().unwrap()).collect();
        self.b1c = self.b1[..].try_into().unwrap();
        self.w2c = self.w2.chunks(H2).map(|c| c.try_into().unwrap()).collect();
        self.b2c = self.b2[..].try_into().unwrap();
        self.vc = self.v[..].try_into().unwrap();
        self
    }

    /// Per side: [sum of the encoded Pokémon, sum of the encoded active ones], 2 H1 each.
    #[inline(always)]
    fn sides(&self, x: &[f32], ids: Option<&[u16]>) -> [[f32; 2 * H1]; 2] {
        let mut out = [[0f32; 2 * H1]; 2];
        // six a side: the fifth and sixth follow the row (and, among the IDs, the others')
        let n = if x.len() >= ROW + MORE * MF { 6 } else { 4 };
        for s in 0..2 {
            for i in 0..n {
                let at = mon_at(s, i, MF, ROW);
                if x[at] == 0.0 {
                    continue; // fainted or absent: encodes as nothing
                }
                let mut hid = self.b1c;
                if let (Some(t), Some(ids)) = (&self.ids, ids) {
                    let of = mon_at(s, i, MON_IDS, IDS);
                        for (n, &id) in ids[of..of + MON_IDS].iter().enumerate() {
                        if let Some(row) = t[n.min(3)].get(id as usize).filter(|_| id > 0) {
                            for k in 0..H1 {
                                hid[k] += row[k];
                            }
                        }
                    }
                }
                for j in 0..MF {
                    let z = x[at + j];
                    if z == 0.0 {
                        continue;
                    }
                    let row = &self.w1c[j];
                    for k in 0..H1 {
                        hid[k] += row[k] * z;
                    }
                }
                let active = x[at + 2] > 0.5;
                let o = &mut out[s];
                for k in 0..H1 {
                    let r = hid[k].max(0.0);
                    o[k] += r;
                    if active {
                        o[H1 + k] += r;
                    }
                }
            }
        }
        out
    }

    #[inline(always)]
    fn head(&self, a: &[f32], c: &[f32], ga: &[f32], gc: &[f32], f: &[f32]) -> f32 {
        let mut acc = self.b2c;
        let mut row = 0;
        for &z in a.iter().chain(c.iter()).chain(ga.iter()).chain(gc.iter()).chain(f.iter()) {
            if z != 0.0 {
                let r = &self.w2c[row];
                for k in 0..H2 {
                    acc[k] += r[k] * z;
                }
            }
            row += 1;
        }
        let mut t = 0f32;
        for k in 0..H2 {
            t += acc[k].max(0.0) * self.vc[k];
        }
        t
    }

    /// Win probability for side 0 of an encoded position.
    pub fn value_encoded(&self, x: &[f32], ids: Option<&[u16]>) -> f32 {
        #[cfg(target_arch = "x86_64")]
        if std::arch::is_x86_feature_detected!("avx2") {
            // the same sums, eight at a time instead of four
            return unsafe { self.value_avx2(x, ids) };
        }
        self.value_in(x, ids)
    }

    #[cfg(target_arch = "x86_64")]
    #[target_feature(enable = "avx2")]
    unsafe fn value_avx2(&self, x: &[f32], ids: Option<&[u16]>) -> f32 {
        self.value_in(x, ids)
    }

    #[inline(always)]
    fn value_in(&self, x: &[f32], ids: Option<&[u16]>) -> f32 {
        let [a, c] = self.sides(x, ids);
        let ga = &x[8 * MF..8 * MF + SG];
        let gc = &x[8 * MF + SG..8 * MF + 2 * SG];
        let f = &x[8 * MF + 2 * SG..ROW];
        let logit = self.head(&a, &c, ga, gc, f) - self.head(&c, &a, gc, ga, f);
        1.0 / (1.0 + (-logit).exp())
    }

    pub fn value(&self, b: &Battle) -> f32 {
        if b.sides.iter().any(|s| s.n > 4) {
            let mut x = [0f32; ROW + MORE * MF];
            let (row, more) = x.split_at_mut(ROW);
            encode_with(b, self.enc, row, more);
            let mut ids = [0u16; IDS + MORE * MON_IDS];
            encode_ids6(b, &mut ids);
            return self.value_encoded(&x, Some(&ids[..]));
        }
        let mut x = [0f32; ROW];
        encode(b, self.enc, &mut x);
        if self.ids.is_none() {
            return self.value_encoded(&x, None);
        }
        let mut ids = [0u16; IDS];
        encode_ids(b, &mut ids);
        self.value_encoded(&x, Some(&ids[..]))
    }
}
