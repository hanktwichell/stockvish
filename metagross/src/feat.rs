//! What the network sees of a position.
//!
//! Nine tokens: each side's four Pokémon (the two on the field first, then the bench in team order; the fainted are
//! left out) and one token for the field. A Pokémon's token holds what it is (ids for the learned tables), how it
//! stands (HP, status, boosts, volatiles) and what the simulator says it can do to the other side and the other side
//! to it: damage by move, who moves first. The network judges; it is not asked to do the arithmetic.
//!
//! Every choice a slot has is an option with its own few facts; the network scores options, and a joint choice's
//! prior is the product of its two slots' options.
use vgc::dex::*;
use vgc::ids::ids;
use vgc::rng::FixedRng;
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::sim::damage::ActiveMove;
use vgc::sim::Ctx;
use vgc::state::*;

/// Numbers in a Pokémon's token, in the field token, and in an option.
pub const F: usize = 96;
pub const G: usize = 40;
pub const OF: usize = 16;
/// Numbers that describe a move whoever uses it (the move tables' fixed part).
pub const MF: usize = 64;
pub const EMPTY: u8 = 255;
/// Token of the field.
pub const FIELD: u8 = 8;

#[derive(Copy, Clone, Debug)]
pub struct Opt {
    pub c: SlotChoice,
    /// Move id + 1; 0 for a switch or a pass.
    pub mv: u16,
    /// The token it is aimed at: a target, the Pokémon coming in, or the field.
    pub tgt: u8,
    pub f: [f32; OF],
}

pub struct Feat {
    /// The side whose view this is: its tokens come first and the value is its chance of winning.
    pub persp: usize,
    /// Team index at each place of each real side.
    pub at: [[u8; 4]; 2],
    pub x: [[f32; F]; 8],
    /// species, ability, item, four moves: each id + 1, 0 for none.
    pub ids: [[u16; 7]; 8],
    pub g: [f32; G],
    /// Options of the four field slots: the viewer's two, then the other side's.
    pub opt: [Vec<Opt>; 4],
    /// Every legal joint choice of each real side, and for each the indexes of its two options.
    pub legal: [Vec<Choice>; 2],
    pub legal_ix: [Vec<[u8; 2]>; 2],
}

pub fn places(b: &Battle) -> [[u8; 4]; 2] {
    let mut at = [[EMPTY; 4]; 2];
    for s in 0..2 {
        let side = &b.sides[s];
        for k in 0..2 { let i = side.active[k]; if i != NONE && side.mons[i as usize].alive() { at[s][k] = i } }
        let mut n = 2;
        for i in 0..side.n as usize { if side.mons[i].alive() && side.active[0] != i as u8 && side.active[1] != i as u8 && n < 4 { at[s][n] = i as u8; n += 1 } }
    }
    at
}

/// A move as its user would use it now: the -ate abilities change a Normal move's type before the damage is worked out.
fn active_move(b: &Battle, p: Pos, id: MoveId) -> ActiveMove {
    let mut am = ActiveMove::new(id);
    let k = ids();
    let ab = b.ability(p);
    if am.category != Category::Status {
        if am.typ == Type::Normal {
            let t = if ab == k.a_pixilate { Some(Type::Fairy) } else if ab == k.a_aerilate { Some(Type::Flying) } else if ab == k.a_refrigerate { Some(Type::Ice) } else if ab == k.a_galvanize { Some(Type::Electric) } else { None };
            if let Some(t) = t { am.typ = t; am.type_changer = true }
        } else if ab == k.a_normalize { am.typ = Type::Normal; am.type_changer = true }
        if ab == k.a_liquidvoice && am.has(flags::SOUND) { am.typ = Type::Water }
    }
    am
}

/// Puts a Pokémon of the bench on the field of a scratch copy (slot 0), so that the simulator's own damage code can be asked about it.
fn place(sc: &mut Battle, s: usize, i: u8) -> Pos {
    let side = &mut sc.sides[s];
    for k in 0..2 { if side.active[k] == i { return Pos::new(s, k); } }
    let old = side.active[0];
    if old != NONE { side.mons[old as usize].active = false }
    side.active[0] = i;
    side.mons[i as usize].active = true;
    Pos::new(s, 0)
}

/// Damage of each of the attacker's moves on the target with a middle roll and no critical hit, as a share of the target's HP now.
fn hits(sc: &mut Battle, a: Pos, t: Pos, spread_foes: bool) -> [f32; 4] {
    let mut out = [0f32; 4];
    let m = *sc.m(a);
    let hp = sc.m(t).hp.max(1) as f32;
    let mut rng = FixedRng { f: 0.5 };
    for k in 0..m.nmoves as usize {
        let mv = dex().mv(m.moves[k]);
        if mv.category == Category::Status || m.pp[k] == 0 { continue; }
        let mut am = active_move(sc, a, m.moves[k]);
        am.spread_hit = spread_foes && matches!(mv.target, Target::AllAdjacentFoes | Target::AllAdjacent);
        let mut cx = Ctx::new(&mut rng);
        let Some(r) = sc.get_damage(&mut cx, a, t, &am) else { continue };
        let n = match mv.multihit { Some((lo, hi)) if lo == hi => lo as f32, Some(_) => 3.0, None => 1.0 };
        out[k] = (r.damage as f32 * n / hp).min(4.0);
    }
    out
}

/// [side][attacker's place][move][target's place on the other side]. Bench against bench is left at zero.
pub fn damage_table(b: &Battle, at: &[[u8; 4]; 2]) -> [[[[f32; 4]; 4]; 4]; 2] {
    let mut d = [[[[0f32; 4]; 4]; 4]; 2];
    let mut shared = *b;
    for s in 0..2 {
        let o = 1 - s;
        let two = at[o][0] != EMPTY && at[o][1] != EMPTY;
        for i in 0..4 {
            if at[s][i] == EMPTY { continue; }
            for j in 0..4 {
                if at[o][j] == EMPTY || (i >= 2 && j >= 2) { continue; }
                let h = if i < 2 && j < 2 { hits(&mut shared, Pos::new(s, i), Pos::new(o, j), two) } else {
                    let mut sc = *b;
                    let (a, t) = (place(&mut sc, s, at[s][i]), place(&mut sc, o, at[o][j]));
                    hits(&mut sc, a, t, two)
                };
                for k in 0..4 { d[s][i][k][j] = h[k] }
            }
        }
    }
    d
}

fn speed_of(b: &Battle, s: usize, i: usize, place: usize) -> f32 {
    if place < 2 { return b.speed(Pos::new(s, place)) as f32; }
    let m = &b.sides[s].mons[i];
    let mut v = m.stats[SPE] as f32;
    if b.sides[s].cond.tailwind > 0 { v *= 2.0 }
    if m.item == ids().i_choicescarf { v *= 1.5 }
    if m.status == Status::Par { v *= 0.5 }
    v
}

pub fn move_feats() -> Vec<[f32; MF]> {
    dex().moves.iter().map(|m| {
        let mut o = [0f32; MF];
        let b = |x: bool| x as u8 as f32;
        if (m.typ as usize) < 18 { o[m.typ as usize] = 1.0 }
        o[18 + m.category as usize] = 1.0;
        o[21] = m.base_power as f32 / 100.0;
        o[22] = m.accuracy.map_or(1.1, |x| x as f32 / 100.0);
        o[23] = m.priority as f32 / 4.0;
        o[24] = b(matches!(m.target, Target::AllAdjacent | Target::AllAdjacentFoes));
        o[25] = b(m.target == Target::AllAdjacent);
        o[26] = b(m.has(flags::CONTACT));
        o[27] = b(m.self_switch);
        o[28] = b(m.force_switch);
        o[29] = m.heal.map_or(0.0, |(x, y)| x as f32 / y as f32);
        o[30] = m.drain.map_or(0.0, |(x, y)| x as f32 / y as f32);
        o[31] = m.recoil.map_or(0.0, |(x, y)| x as f32 / y as f32);
        o[32] = b(m.multihit.is_some());
        o[33] = b(m.stalling);
        o[34] = b(m.breaks_protect);
        o[35] = b(m.selfdestruct);
        o[36] = b(m.has(flags::SOUND));
        o[37] = b(m.has(flags::POWDER));
        o[38] = b(m.has(flags::RECHARGE));
        o[39] = b(m.has(flags::CHARGE));
        o[40] = b(matches!(m.target, Target::AdjacentAlly | Target::AdjacentAllyOrSelf));
        o[41] = b(m.target == Target::User);
        o[42] = b(matches!(m.target, Target::AllySide | Target::AllyTeam | Target::Allies));
        o[43] = b(m.target == Target::FoeSide);
        o[44] = b(m.target == Target::All);
        let sum = |x: &Boosts| (x.iter().filter(|v| **v > 0).map(|v| *v as f32).sum::<f32>() / 4.0, x.iter().filter(|v| **v < 0).map(|v| *v as f32).sum::<f32>() / 4.0);
        if let Some(x) = m.self_boosts.as_ref().or(m.self_boost.as_ref()) { let (p, n) = sum(x); o[45] = p; o[46] = n; }
        if let Some(x) = &m.boosts { let (p, n) = sum(x); o[47] = p; o[48] = n; o[49] = x[B_SPE] as f32 / 2.0; }
        if let Some(s) = m.status { o[49 + s as usize] = 1.0 }
        let sc = m.side_condition.as_deref().unwrap_or("");
        o[56] = b(sc == "tailwind");
        o[57] = b(matches!(sc, "reflect" | "lightscreen" | "auroraveil"));
        o[58] = b(matches!(sc, "wideguard" | "quickguard"));
        o[59] = b(m.weather.is_some()) + 0.5 * b(m.terrain.is_some());
        o[60] = b(m.pseudo_weather.as_deref() == Some("trickroom"));
        let v = m.volatile.as_deref().unwrap_or("");
        o[61] = b(v == "taunt") + 0.5 * b(v == "encore");
        o[62] = b(matches!(v, "followme" | "ragepowder")) + 0.5 * b(v == "helpinghand");
        o[63] = b(m.id == "fakeout") + 0.5 * b(!m.secondaries.is_empty());
        o
    }).collect()
}

impl Feat {
    pub fn token(&self, real_side: usize, place: usize) -> u8 { (if real_side == self.persp { 0 } else { 4 } + place) as u8 }

    /// `opts`: also the legal choices and the options (the value alone doesn't need them).
    pub fn new(b: &Battle, persp: usize, opts: bool) -> Feat {
        let at = places(b);
        let dmg = damage_table(b, &at);
        let d = dex();
        let k = ids();
        let tr = b.field.trick_room > 0;
        let mut f = Feat { persp, at, x: [[0.0; F]; 8], ids: [[0; 7]; 8], g: [0.0; G], opt: Default::default(), legal: if opts { [b.legal_choices(0, true), b.legal_choices(1, true)] } else { Default::default() }, legal_ix: Default::default() };
        let mut spd = [[0f32; 4]; 2];
        for s in 0..2 { for i in 0..4 { if at[s][i] != EMPTY { spd[s][i] = speed_of(b, s, at[s][i] as usize, i) } } }
        let b1 = |x: bool| x as u8 as f32;
        for s in 0..2 {
            let o = 1 - s;
            for i in 0..4 {
                if at[s][i] == EMPTY { continue; }
                let m = &b.sides[s].mons[at[s][i] as usize];
                let t = f.token(s, i) as usize;
                let id = &mut f.ids[t];
                id[0] = m.species + 1; id[1] = m.ability + 1; id[2] = m.item + 1;
                for q in 0..m.nmoves as usize { id[3 + q] = m.moves[q] + 1 }
                let x = &mut f.x[t];
                for q in 0..6 { x[q] = m.stats[q] as f32 / 200.0 }
                for ty in m.cur_types() { if (ty as usize) < 18 { x[6 + ty as usize] = 1.0 } }
                x[24] = m.hp_fraction();
                x[25] = 1.0;
                x[26] = b1(i < 2);
                x[27] = b1(i == 1);
                if m.status != Status::None { x[27 + m.status as usize] = 1.0 }
                x[34] = m.status_turns as f32 / 3.0;
                for q in 0..7 { x[35 + q] = m.boosts[q] as f32 / 6.0 }
                x[42] = b1(m.can_mega.is_some() && !b.sides[s].mega_used);
                x[43] = b1(d.sp(m.species).is_mega);
                let v = &m.vol;
                x[44] = b1(v.stall_counter > 1) + b1(v.stall_counter > 3);
                x[45] = v.taunt_turns as f32 / 3.0;
                x[46] = v.encore_turns as f32 / 3.0;
                x[47] = b1(v.substitute > 0);
                x[48] = b1(v.confusion > 0);
                x[49] = b1(v.choice_lock.is_some());
                x[50] = v.yawn as f32;
                x[51] = v.perish as f32 / 3.0;
                x[52] = b1(v.leech_seed.is_some());
                x[53] = b1(v.disable_turns > 0);
                x[54] = b1(i < 2 && m.move_actions == 0);
                x[55] = b1(m.item != NO_ITEM);
                x[56] = b1(m.item_lost);
                x[57] = b1(v.trapped || v.partial_trap > 0);
                x[58] = b1(v.charging.is_some() || v.recharge || v.locked_move.is_some());
                x[59] = spd[s][i] / 300.0;
                x[60] = m.hp as f32 / 250.0;
                x[61] = b1(d.item(m.item).is_choice);
                x[62] = b1(d.item(m.item).is_berry);
                x[63] = b1(m.item == k.i_focussash && m.hp == m.maxhp);
                for j in 0..4 {
                    if at[o][j] == EMPTY { continue; }
                    let (a, c) = (spd[s][i], spd[o][j]);
                    x[64 + j] = if a == c { 0.5 } else { b1((a > c) != tr) };
                    let best = (0..4).map(|q| dmg[s][i][q][j]).fold(0.0, f32::max);
                    x[68 + j] = best.min(2.0) / 2.0;
                    x[72 + j] = b1(best >= 1.0);
                    let back = (0..4).map(|q| dmg[o][j][q][i]).fold(0.0, f32::max);
                    x[76 + j] = back.min(2.0) / 2.0;
                    x[80 + j] = b1(back >= 1.0);
                }
                for q in 0..4 { for j in 0..2 { x[84 + q * 2 + j] = dmg[s][i][q][j].min(2.0) / 2.0 } }
                for q in 0..m.nmoves as usize { x[92 + q] = b1(m.pp[q] > 0) }
            }
        }
        // the field, from the viewer's side
        let g = &mut f.g;
        let fl = &b.field;
        if fl.weather != Weather::None { g[fl.weather as usize - 1] = 1.0; g[4] = fl.weather_turns as f32 / 5.0 }
        if fl.terrain != Terrain::None { g[5 + fl.terrain as usize - 1] = 1.0; g[9] = fl.terrain_turns as f32 / 5.0 }
        g[10] = fl.trick_room as f32 / 5.0;
        g[11] = b1(fl.gravity > 0);
        g[12] = (b.turn as f32 / 10.0).min(3.0);
        g[13] = b1(b.request == RequestKind::Switch);
        g[14] = b1(b.mid_turn);
        for z in 0..2 {
            let s = if z == 0 { persp } else { 1 - persp };
            let c = &b.sides[s].cond;
            let q = 16 + z * 12;
            g[q] = c.tailwind as f32 / 4.0;
            g[q + 1] = c.reflect as f32 / 5.0;
            g[q + 2] = c.light_screen as f32 / 5.0;
            g[q + 3] = c.aurora_veil as f32 / 5.0;
            g[q + 4] = b1(b.sides[s].mega_used);
            g[q + 5] = b.pokemon_left(s) as f32 / 4.0;
            g[q + 6] = b1(c.safeguard > 0);
            g[q + 7] = b1(c.stealth_rock) + c.spikes as f32 / 3.0;
            g[q + 8] = (0..b.sides[s].n as usize).map(|i| b.sides[s].mons[i].hp_fraction()).sum::<f32>() / 4.0;
            g[q + 9] = b1(b.switch_mask[s] & 1 != 0);
            g[q + 10] = b1(b.switch_mask[s] & 2 != 0);
        }
        if !opts { return f; }
        for s in 0..2 {
            let o = 1 - s;
            let mut lists: [Vec<SlotChoice>; 2] = Default::default();
            let mut ix = Vec::with_capacity(f.legal[s].len());
            for c in &f.legal[s] {
                let mut e = [0u8; 2];
                for q in 0..2 { e[q] = match lists[q].iter().position(|x| *x == c.slots[q]) { Some(i) => i, None => { lists[q].push(c.slots[q]); lists[q].len() - 1 } } as u8 }
                ix.push(e);
            }
            f.legal_ix[s] = ix;
            for q in 0..2 {
                let slot = if s == persp { q } else { 2 + q };
                let me = if at[s][q] != EMPTY { Some(&b.sides[s].mons[at[s][q] as usize]) } else { None };
                let own = |team: u8| (0..4).find(|&i| at[s][i] == team).map_or(FIELD, |i| f.token(s, i));
                let mut v = Vec::with_capacity(lists[q].len());
                for c in &lists[q] {
                    let mut e = Opt { c: *c, mv: 0, tgt: FIELD, f: [0.0; OF] };
                    match *c {
                        SlotChoice::Pass => e.f[5] = 1.0,
                        SlotChoice::Switch(i) => { e.f[1] = 1.0; e.tgt = own(i) }
                        SlotChoice::Move { slot: ms, target, mega } => {
                            e.f[0] = 1.0; e.f[2] = b1(mega);
                            let Some(m) = me else { v.push(e); continue };
                            let id = if ms < 4 { m.moves[ms as usize] } else { k.m_struggle };
                            if (id as usize) >= d.moves.len() { v.push(e); continue }
                            let mv = d.mv(id);
                            e.mv = id + 1;
                            let hit = |j: usize| if ms < 4 { dmg[s][q][ms as usize][j] } else { 0.0 };
                            match target {
                                1 | 2 => { let j = (target - 1) as usize; e.tgt = f.token(o, j); e.f[7] = hit(j).min(2.0) / 2.0; e.f[8] = b1(hit(j) >= 1.0); e.f[13] = f.x[f.token(s, q) as usize][64 + j]; }
                                -1 | -2 => { e.tgt = f.token(s, (-target - 1) as usize); e.f[4] = 1.0 }
                                _ => {
                                    if matches!(mv.target, Target::AllAdjacentFoes | Target::AllAdjacent) { e.f[6] = 1.0; e.f[7] = hit(0).min(2.0) / 2.0; e.f[15] = hit(1).min(2.0) / 2.0; e.f[8] = 0.5 * (b1(hit(0) >= 1.0) + b1(hit(1) >= 1.0)); }
                                    e.f[3] = 1.0;
                                }
                            }
                            e.f[9] = mv.accuracy.map_or(1.0, |a| a as f32 / 100.0);
                            e.f[10] = mv.priority as f32 / 3.0;
                            e.f[11] = b1(mv.stalling);
                            e.f[12] = b1(mv.category == Category::Status);
                            e.f[14] = b1(ms == 4);
                        }
                    }
                    v.push(e);
                }
                f.opt[slot] = v;
            }
        }
        f
    }

    /// The four slots' options for real side `s`: (slot of the network, list).
    pub fn slots(&self, s: usize) -> [usize; 2] { if s == self.persp { [0, 1] } else { [2, 3] } }
}
