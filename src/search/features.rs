//! Features for the learned evaluation. Each is computed per side and the model sees side 0's minus side 1's,
//! so with no bias term the evaluation is symmetric: eval(swapped) = 1 - eval.

use crate::dex::*;
use crate::ids::ids;
use crate::rng::FixedRng;
use crate::sim::damage::ActiveMove;
use crate::sim::Ctx;
use crate::state::*;

pub const NAMES: [&str; 20] = [
    "alive", "hp", "hp_active", "bench_hp", "burned_phys", "paralyzed", "asleep", "poisoned", "boost_off", "boost_spe",
    "boost_def", "tailwind", "screens", "trick_room_good", "faster_pairs", "pressure", "ko_threats", "fast_ko_threats",
    "mega_left", "fake_out",
];
pub const N: usize = NAMES.len();

/// Damage fraction (of the target's current HP, capped at 1) of the best attack from `p` at `t`, mid roll, no
/// crit; and whether it KOs.
fn best_hit(b: &Battle, scratch: &mut Battle, p: Pos, t: Pos) -> (f32, bool) {
    let d = dex();
    let m = b.m(p);
    let thp = b.m(t).hp.max(1) as f32;
    let two_foes = b.foes_alive(p).count() == 2;
    let mut best = 0f32;
    let mut rng = FixedRng { f: 0.5 };
    *scratch = *b;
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
        let am = ActiveMove::new(id);
        let mut cx = Ctx::new(&mut rng);
        if let Some(r) = scratch.get_damage(&mut cx, p, t, &am) {
            let mut dmg = r.damage as f32;
            if mv.target.is_spread() && two_foes {
                dmg *= 0.75;
            }
            best = best.max(dmg / thp);
        }
    }
    (best.min(1.0), best >= 1.0)
}

fn side_features(b: &Battle, s: usize, scratch: &mut Battle, out: &mut [f32; N]) {
    let side = &b.sides[s];
    let o = 1 - s;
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
        if m.active && m.move_actions == 0 && m.moves[..m.nmoves as usize].contains(&ids().m_fakeout) {
            out[19] += 1.0;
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
    for slot in 0..2 {
        let p = Pos::new(s, slot);
        if !b.is_active_alive(p) {
            continue;
        }
        for tslot in 0..2 {
            let t = Pos::new(o, tslot);
            if !b.is_active_alive(t) {
                continue;
            }
            let faster = b.action_speed(p) > b.action_speed(t);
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

/// Side 0's features minus side 1's.
pub fn features(b: &Battle) -> [f32; N] {
    let mut scratch = *b;
    let mut a = [0f32; N];
    let mut c = [0f32; N];
    side_features(b, 0, &mut scratch, &mut a);
    side_features(b, 1, &mut scratch, &mut c);
    let mut d = [0f32; N];
    for i in 0..N {
        d[i] = a[i] - c[i];
    }
    d
}
