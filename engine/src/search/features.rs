//! Features for the learned evaluation. Each is computed per side and the model sees side 0's minus side 1's,
//! so with no bias term the evaluation is symmetric: eval(swapped) = 1 - eval.

use crate::dex::*;
use crate::ids::ids;
use crate::rng::FixedRng;
use crate::sim::damage::ActiveMove;
use crate::sim::Ctx;
use crate::state::*;

pub const NAMES: [&str; 28] = [
    "alive", "hp", "hp_active", "bench_hp", "burned_phys", "paralyzed", "asleep", "poisoned", "boost_off", "boost_spe",
    "boost_def", "tailwind", "screens", "trick_room_good", "faster_pairs", "pressure", "ko_threats", "fast_ko_threats",
    "mega_left", "fake_out", "actives_alive", "sash", "redirect", "intimidate_back", "protect_ready", "speed_ctrl",
    "item_lost", "priority",
];
pub const N: usize = NAMES.len();

/// Skip the real damage calculation (fast; the weights are fitted on these features as computed).
const ROUGH_ONLY: bool = true;

/// Damage fraction (of the target's current HP, capped at 1) of the best attack from `p` at `t`, mid roll, no
/// crit; and whether it KOs. The moves are ranked by a rough estimate (power, STAB, type chart, attack/defense) and
/// only the best ones go through the real damage calculation.
fn best_hit(b: &Battle, scratch: &mut Battle, p: Pos, t: Pos) -> (f32, bool) {
    let d = dex();
    let m = b.m(p);
    let tm = b.m(t);
    let thp = tm.hp.max(1) as f32;
    let two_foes = b.foes_alive(p).count() == 2;
    let mut rough: [(f32, usize); 4] = [(-1.0, 0); 4];
    for i in 0..m.nmoves as usize {
        let id = m.moves[i];
        let mv = d.mv(id);
        if mv.is_status() || m.pp[i] == 0 {
            continue;
        }
        if m.vol.choice_lock.map_or(false, |l| l != id) || (m.vol.encore_turns > 0 && m.vol.encore_move as usize != i) {
            continue;
        }
        if id == ids().m_fakeout && m.move_actions > 0 {
            continue;
        }
        let Some(tmod) = b.type_mod(mv.typ, t) else { continue };
        let bp = if mv.base_power == 0 { 60.0 } else { mv.base_power as f32 };
        let stab = if m.has_type(mv.typ) { 1.5 } else { 1.0 };
        let (a, df) = if mv.category == Category::Physical {
            (Battle::boost_mult(m.stats[ATK] as u32, m.boosts[B_ATK]), Battle::boost_mult(tm.stats[DEF] as u32, tm.boosts[B_DEF]))
        } else {
            (Battle::boost_mult(m.stats[SPA] as u32, m.boosts[B_SPA]), Battle::boost_mult(tm.stats[SPD] as u32, tm.boosts[B_SPD]))
        };
        let spread = if mv.target.is_spread() && two_foes { 0.75 } else { 1.0 };
        rough[i] = (bp * stab * 2f32.powi(tmod as i32) * spread * a as f32 / df.max(1) as f32, i);
    }
    if ROUGH_ONLY {
        // the damage formula, mid roll: (22 at level 50 * bp * A / D / 50 + 2) * modifiers * 0.925
        let mut best = 0f32;
        for &(score, i) in &rough {
            if score < 0.0 {
                continue;
            }
            let mv = d.mv(m.moves[i]);
            let bp = if mv.base_power == 0 { 60.0 } else { mv.base_power as f32 };
            let ratio = score / bp; // stab * eff * spread * A / D
            let mut dmg = ((2 * m.level as u32 / 5 + 2) as f32 * bp / 50.0) * ratio + 2.0 * ratio;
            if m.status == Status::Brn && mv.category == Category::Physical {
                dmg *= 0.5;
            }
            best = best.max(dmg * 0.925 / thp);
        }
        return (best.min(1.0), best >= 1.0);
    }
    rough.sort_by(|x, y| y.0.partial_cmp(&x.0).unwrap());
    let mut rng = FixedRng { f: 0.5 };
    let ti = b.sides[t.side as usize].active[t.slot as usize] as usize;
    let mut best = 0f32;
    let mut done = 0;
    for &(score, i) in &rough {
        if score < 0.0 || done >= 1 {
            break;
        }
        let id = m.moves[i];
        let am = ActiveMove::new(id);
        let mut cx = Ctx::new(&mut rng);
        let r = scratch.get_damage(&mut cx, p, t, &am);
        // a resist berry eaten in the calculation: put the target back as it was
        if scratch.sides[t.side as usize].mons[ti].item != b.sides[t.side as usize].mons[ti].item {
            scratch.sides[t.side as usize].mons[ti] = b.sides[t.side as usize].mons[ti];
        }
        if let Some(r) = r {
            let mut dmg = r.damage as f32;
            if d.mv(id).target.is_spread() && two_foes {
                dmg *= 0.75;
            }
            best = best.max(dmg / thp);
            done += 1;
        }
    }
    (best.min(1.0), best >= 1.0)
}

fn side_features(b: &Battle, s: usize, scratch: &mut Battle, out: &mut [f32; N]) {
    let side = &b.sides[s];
    let o = 1 - s;
    let k = ids();
    let d = dex();
    for i in 0..side.n as usize {
        let m = &side.mons[i];
        if !m.alive() {
            continue;
        }
        let frac = m.hp as f32 / m.maxhp.max(1) as f32;
        out[0] += 1.0;
        out[1] += frac;
        if m.active {
            out[2] += frac;
        } else {
            out[3] += frac;
        }
        match m.status {
            Status::Brn if m.stats[ATK] >= m.stats[SPA] => out[4] += 1.0,
            Status::Par => out[5] += 1.0,
            Status::Slp | Status::Frz => out[6] += 1.0,
            Status::Psn | Status::Tox => out[7] += 1.0,
            _ => {}
        }
        if m.active {
            out[8] += (m.boosts[B_ATK].max(m.boosts[B_SPA]) as f32).clamp(-2.0, 4.0);
            out[9] += (m.boosts[B_SPE] as f32).clamp(-2.0, 2.0);
            out[10] += ((m.boosts[B_DEF] + m.boosts[B_SPD]) as f32 / 2.0).clamp(-2.0, 3.0);
        }
        if m.can_mega.is_some() && !side.mega_used {
            out[18] = 1.0;
        }
        let moves = &m.moves[..m.nmoves as usize];
        if m.active && m.move_actions == 0 && moves.contains(&k.m_fakeout) {
            out[19] += 1.0;
        }
        if m.active {
            out[20] += 1.0;
        }
        if m.item == k.i_focussash && m.hp == m.maxhp {
            out[21] += 1.0;
        }
        if moves.contains(&k.m_followme) || moves.contains(&k.m_ragepowder) {
            out[22] += 1.0;
        }
        if !m.active && m.ability == k.a_intimidate {
            out[23] += 1.0;
        }
        if m.active {
            let prot = [k.m_protect, k.m_detect, k.m_spikyshield, k.m_kingsshield, k.m_banefulbunker, k.m_silktrap, k.m_burningbulwark];
            if moves.iter().any(|x| prot.contains(x) && m.last_move != Some(*x)) {
                out[24] += 1.0;
            }
        }
        if (side.cond.tailwind == 0 && moves.contains(&k.m_tailwind))
            || (b.field.trick_room == 0 && moves.contains(&k.m_trickroom))
            || moves.contains(&k.m_icywind)
            || moves.contains(&k.m_electroweb)
        {
            out[25] += 1.0;
        }
        if m.item_lost || (m.item == NO_ITEM && m.last_item != NO_ITEM) {
            out[26] += 1.0;
        }
        if moves.iter().any(|&x| x != k.m_fakeout && d.mv(x).priority > 0 && !d.mv(x).is_status()) {
            out[27] += 1.0;
        }
    }
    out[11] = side.cond.tailwind as f32 / 4.0;
    out[12] = (side.cond.reflect.max(side.cond.aurora_veil) + side.cond.light_screen.max(side.cond.aurora_veil)) as f32 / 5.0;
    if b.field.trick_room > 0 {
        let mean = |si: usize| {
            let sd = &b.sides[si];
            let v: Vec<f32> = sd.mons[..sd.n as usize].iter().filter(|m| m.alive()).map(|m| m.stats[SPE] as f32).collect();
            if v.is_empty() { 0.0 } else { v.iter().sum::<f32>() / v.len() as f32 }
        };
        if mean(s) < mean(o) {
            out[13] = b.field.trick_room as f32 / 4.0;
        }
    }
    // the active matchup: who moves first, and how hard each of ours hits each of theirs
    let speed = |q: Pos| if b.is_active_alive(q) { b.action_speed(q) } else { 0 };
    let sp_o = [speed(Pos::new(o, 0)), speed(Pos::new(o, 1))];
    for slot in 0..2 {
        let p = Pos::new(s, slot);
        if !b.is_active_alive(p) {
            continue;
        }
        let sp_p = speed(p);
        for tslot in 0..2 {
            let t = Pos::new(o, tslot);
            if !b.is_active_alive(t) {
                continue;
            }
            let faster = sp_p > sp_o[tslot];
            if faster {
                out[14] += 1.0;
            }
            let (f, ko) = best_hit(b, scratch, p, t);
            out[15] += f;
            if ko {
                out[16] += 1.0;
                if faster {
                    out[17] += 1.0;
                }
            }
        }
    }
}

/// Each side's features (side 0's, side 1's).
pub fn side_pair(b: &Battle) -> ([f32; N], [f32; N]) {
    let mut scratch = *b;
    let mut a = [0f32; N];
    let mut c = [0f32; N];
    side_features(b, 0, &mut scratch, &mut a);
    side_features(b, 1, &mut scratch, &mut c);
    (a, c)
}

/// Side 0's features minus side 1's.
pub fn features(b: &Battle) -> [f32; N] {
    let (a, c) = side_pair(b);
    let mut d = [0f32; N];
    for i in 0..N {
        d[i] = a[i] - c[i];
    }
    d
}
