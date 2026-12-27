//! A battle as the network sees it: for each Pokémon a list of facts and a few figures, for each side's one on the field more facts,
//! and the facts of the field. Facts are numbers in one of three vocabularies; 0 is none. Training reads what this writes.
use pikapro::state::*;
use pikapro::*;
use pikapro_data::Stat;

pub const MON: usize = 14; pub const NUM: usize = 8; pub const ACT: usize = 24; pub const FLD: usize = 32;
/// Sizes of the vocabularies.
pub const V_MON: usize = 1 + 1500 + 620 + 330 + 20 + 20 + 900 + 24; pub const V_ACT: usize = 1 + 91 + 128 + 900 + 900 + 32; pub const V_FLD: usize = 1 + 200;
pub const SPE: u16 = 1; pub const ITM: u16 = SPE + 1500; pub const ABI: u16 = ITM + 620; pub const TER: u16 = ABI + 330; pub const TED: u16 = TER + 20; pub const MOV: u16 = TED + 20; pub const STA: u16 = MOV + 900;
pub const BOO: u16 = 1; pub const VOL: u16 = BOO + 91; const LCK: u16 = VOL + 128; const ENC: u16 = LCK + 900; const MSC: u16 = ENC + 900;

#[derive(Clone, Copy)]
#[repr(C)]
pub struct Feat { /// By side, the one on the field (or last on it) first.
    pub mon: [[[u16; MON]; 6]; 2], pub num: [[[f32; NUM]; 6]; 2], pub act: [[u16; ACT]; 2], pub fld: [[u16; FLD / 2]; 2] }

struct L<'a>(&'a mut [u16], usize);
impl L<'_> { #[inline] fn p(&mut self, x: u16) { if self.1 < self.0.len() { self.0[self.1] = x; self.1 += 1 } } }

pub fn feat(b: &Battle) -> Feat {
    let s = b.state(); let mut f = Feat { mon: [[[0; MON]; 6]; 2], num: [[[0.0; NUM]; 6]; 2], act: [[0; ACT]; 2], fld: [[0; FLD / 2]; 2] };
    let sp = SideId::BOTH.map(|k| s.side(k).team.iter().next().filter(|p| p.hp > 0).map_or(0, |p| p.speed));
    for (k, d) in s.sides.iter().enumerate() {
        for (i, p) in d.team.iter().enumerate().take(6) {
            let mut l = L(&mut f.mon[k][i], 0);
            if p.hp == 0 { l.p(STA); continue }
            l.p(SPE + p.species.0); l.p(ITM + p.item.map_or(619, |x| x.0)); l.p(ABI + p.ability.0); l.p(TER + p.tera_type as u16); if p.terastallized { l.p(TED + p.tera_type as u16) }
            l.p(STA + match p.status { Status::None => 1, Status::Burn => 2, Status::Freeze { .. } => 3, Status::Paralysis => 4, Status::Poison => 5, Status::Toxic { counter } => 6 + (counter as u16).min(6), Status::Sleep { turns } => 13 + (turns as u16).min(4) });
            for m in p.moves.iter() { if m.pp > 0 { l.p(MOV + m.id.0) } }
            let t = &p.stats; let h = t[Stat::Hp].max(1) as f32; let g = |x: Stat| t[x] as f32 / 256.0;
            f.num[k][i] = [1.0, p.hp as f32 / h, h / 384.0, g(Stat::Atk), g(Stat::Def), g(Stat::SpA), g(Stat::SpD), g(Stat::Spe)];
        }
        let mut n = L(&mut f.fld[k], 0); let c = &d.conditions; let o = 1u16;
        if c.stealth_rock > 0 { n.p(o) } if c.spikes > 0 { n.p(o + c.spikes as u16) } if c.toxic_spikes > 0 { n.p(o + 3 + c.toxic_spikes as u16) } if c.sticky_web > 0 { n.p(o + 6) }
        for (j, x) in [c.reflect, c.light_screen, c.aurora_veil, c.tailwind].into_iter().enumerate() { if x > 0 { n.p(o + 7 + j as u16 * 8 + (x as u16).min(8) - 1) } }
        if c.safeguard > 0 { n.p(o + 39) } if d.gimmicks_used.contains(Gimmick::Terastallize) { n.p(o + 40) } if d.future_moves[0].is_some() { n.p(o + 41) } if c.slots[0].order.iter().any(|x| *x == SlotCondition::Wish) { n.p(o + 42) }
        n.p(o + 43 + match b.legal_actions(SideId::BOTH[k]).slot(0).len() { 0 => 0, _ if d.active[0].is_none() => 1, _ => 2 }); n.p(o + 46 + d.team.iter().filter(|p| p.hp > 0).count() as u16);
        // whose turn comes first
        if sp[k] > sp[1 - k] { n.p(o + 53) }
        if k == 0 { let g = &s.field; let o = 60u16; if let Some(w) = g.weather { n.p(o + w as u16 * 8 + (g.weather_turns as u16).min(7)) } if let Some(t) = g.terrain { n.p(o + 56 + t as u16 * 8 + (g.terrain_turns as u16).min(7)) } if g.trick_room_turns > 0 { n.p(o + 88 + g.trick_room_turns.min(7) as u16) } if g.gravity_turns > 0 { n.p(o + 96) } }
        else { let g = &s.field; let o = 60u16; if let Some(w) = g.weather { n.p(o + w as u16 * 8 + (g.weather_turns as u16).min(7)) } if let Some(t) = g.terrain { n.p(o + 56 + t as u16 * 8 + (g.terrain_turns as u16).min(7)) } if g.trick_room_turns > 0 { n.p(o + 88 + g.trick_room_turns.min(7) as u16) } if g.gravity_turns > 0 { n.p(o + 96) } }
        let Some(p) = d.team.iter().next().filter(|p| p.hp > 0 && d.active[0].is_some()) else { continue };
        let mut a = L(&mut f.act[k], 0); let q = &p.boosts; let c = &p.volatile_counters;
        a.p(MSC); for (j, x) in [q.atk, q.def, q.spa, q.spd, q.spe, q.accuracy, q.evasion].into_iter().enumerate() { if x != 0 { a.p(BOO + j as u16 * 13 + (x + 6) as u16) } }
        for v in p.volatiles.in_order() { a.p(VOL + v.trailing_zeros() as u16) }
        if p.volatiles.has(Volatiles::CHOICE_LOCK) { a.p(LCK + c.choice_lock.0) } else if p.volatiles.has(Volatiles::LOCKED_MOVE) { a.p(LCK + c.locked_move_id.0) } if p.volatiles.has(Volatiles::ENCORE) { a.p(ENC + c.encore_move.0) }
        if p.active_move_actions == 0 { a.p(MSC + 1) } if p.trapped { a.p(MSC + 2) } if p.protect_counter > 0 { a.p(MSC + 3) } if c.perish_song > 0 { a.p(MSC + 3 + c.perish_song.min(4) as u16) }
    }
    f
}
/// The number of a move, for the policy.
pub fn move_no(m: pikapro_data::MoveId) -> u16 { m.0.min(899) }
