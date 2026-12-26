//! A first evaluation by hand, until there is a network: what each side has left, as a win chance.
use pikapro::state::*;
use pikapro::*;
use pikapro_data::Stat;

fn mon(p: &PokemonState, active: bool) -> f32 {
    if p.hp == 0 { return 0.0; }
    let mut v = 0.6 + p.hp as f32 / p.stats[Stat::Hp].max(1) as f32;
    v -= match p.status { Status::None => 0.0, Status::Burn => if p.stats[Stat::Atk] > p.stats[Stat::SpA] { 0.25 } else { 0.1 }, Status::Paralysis => 0.15, Status::Poison => 0.1, Status::Toxic { .. } => 0.25, Status::Sleep { .. } => 0.3, Status::Freeze { .. } => 0.4 };
    if p.item.is_some() { v += 0.05 }
    if active {
        let b = &p.boosts; let s = |x: i8| if x > 0 { (x as f32).min(4.0) } else { 0.8 * x as f32 };
        v += 0.12 * s(b.atk.max(b.spa)) + 0.07 * (s(b.def) + s(b.spd)) + 0.12 * s(b.spe);
        if p.volatiles.has(Volatiles::SUBSTITUTE) { v += 0.2 }
        if p.volatiles.has(Volatiles::LEECH_SEED) { v -= 0.2 }
        if p.volatiles.has(Volatiles::CONFUSION) { v -= 0.1 }
    }
    v
}
/// Side 0's win chance.
pub fn value(b: &Battle) -> f32 {
    if let Some(r) = b.result() { return match r.winner { Some(SideId::P1) => 1.0, Some(_) => 0.0, None => 0.5 }; }
    let s = b.state(); let mut v = [0f32; 2];
    for (k, d) in s.sides.iter().enumerate() {
        let act = d.active[0]; let mut n = 0.0;
        for (i, p) in d.team.iter().enumerate() { v[k] += mon(p, act == Some(i as u8)); if p.hp > 0 && act != Some(i as u8) { n += 1.0 } }
        let c = &d.conditions;
        v[k] -= n * (0.06 * c.stealth_rock as f32 + 0.04 * c.spikes as f32 + 0.03 * c.toxic_spikes as f32 + 0.03 * c.sticky_web as f32);
        v[k] += 0.12 * ((c.reflect > 0) as u8 + (c.light_screen > 0) as u8 + 2 * (c.aurora_veil > 0) as u8) as f32 + 0.1 * (c.tailwind > 0) as u8 as f32;
        if !d.team.iter().any(|p| p.terastallized) { v[k] += 0.25 }
    }
    1.0 / (1.0 + (-1.1 * (v[0] - v[1])).exp())
}
