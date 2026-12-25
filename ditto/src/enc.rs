//! What the network sees (from Salamence's, made for six a side). A position becomes up to twelve Pokémon (each side: field slots 0 and 1, then the bench), a
//! row of field facts per point of view, and a row of facts per option. Everything relational (damage, knock-outs,
//! who moves first) is computed here rather than left to the network.
use crate::facts::*;
use std::sync::OnceLock;
use vgc::dex::*;
use vgc::ids::ids;
use vgc::sim::choice::SlotChoice;
use vgc::state::*;

/// Places a side: the field's two and the bench. A side's tokens: its places and its field.
pub const N: usize = 6;
pub const TOK: usize = N + 1;
pub const NS: usize = 30;
pub const ND: usize = REL + 7 * N;
pub const NF: usize = 48;
pub const NO: usize = 40;
pub const NM: usize = 72;
pub const NI: usize = 6;
pub const REL: usize = 48;

/// Facts of a set that don't change during the battle (beyond its ids).
pub fn static_feats(m: &Mon, o: &mut [f32; NS]) {
    *o = [0.0; NS];
    for i in 0..6 { o[i] = m.stats[i] as f32 / 150.0 }
    for t in m.cur_types() { if (t as usize) < 18 { o[6 + t as usize] = 1.0 } }
    o[24] = (m.weight_hg as f32 / 2000.0).min(127.0 / 64.0);
    o[25] = m.nmoves as f32 / 4.0;
    o[26] = dex().sp(m.species).is_mega as u8 as f32;
    o[27] = m.can_mega.is_some() as u8 as f32;
    o[28] = m.level as f32 / 60.0;
}

/// A table row per move: what it is.
pub fn move_feats() -> &'static Vec<[f32; NM]> {
    static T: OnceLock<Vec<[f32; NM]>> = OnceLock::new();
    T.get_or_init(|| dex().moves.iter().map(|m| {
        let mut o = [0f32; NM];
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
        let plus = |x: &Boosts| (x.iter().filter(|v| **v > 0).map(|v| *v as f32).sum::<f32>() / 4.0, x.iter().filter(|v| **v < 0).map(|v| *v as f32).sum::<f32>() / 4.0);
        if let Some(x) = m.self_boosts.as_ref().or(m.self_boost.as_ref()) { let (p, n) = plus(x); o[45] = p; o[46] = n; }
        if let Some(x) = &m.boosts { let (p, n) = plus(x); o[47] = p; o[48] = n; o[49] = x[4] as f32 / 2.0; }
        if let Some(s) = m.status { o[49 + s as usize] = 1.0 }
        let sc = m.side_condition.as_deref().unwrap_or("");
        o[56] = b(sc == "tailwind"); o[57] = b(matches!(sc, "reflect" | "lightscreen" | "auroraveil"));
        o[58] = b(matches!(sc, "wideguard" | "quickguard")); o[59] = b(matches!(sc, "stealthrock" | "spikes" | "toxicspikes" | "stickyweb"));
        o[60] = b(m.weather.is_some()); o[61] = b(m.terrain.is_some()); o[62] = b(m.pseudo_weather.as_deref() == Some("trickroom"));
        let v = m.volatile.as_deref().unwrap_or("");
        o[63] = b(v == "taunt"); o[64] = b(v == "encore"); o[65] = b(matches!(v, "followme" | "ragepowder")); o[66] = b(v == "helpinghand");
        o[67] = b(v == "substitute"); o[68] = b(matches!(v, "disable" | "yawn" | "leechseed" | "confusion"));
        o[69] = m.secondaries.len() as f32 / 2.0; o[70] = m.crit_ratio as f32 / 3.0; o[71] = b(m.id == "fakeout");
        o
    }).collect())
}
pub fn item_feats() -> &'static Vec<[f32; NI]> {
    static T: OnceLock<Vec<[f32; NI]>> = OnceLock::new();
    T.get_or_init(|| dex().items.iter().enumerate().map(|(i, m)| { let b = |x: bool| x as u8 as f32; [b(i > 0), b(m.is_berry), b(m.is_choice), b(!m.mega_stone.is_empty()), b(vgc::sim::damage::type_boost_item(i as u16).is_some()), b(vgc::sim::damage::resist_berry(i as u16).is_some())] }).collect())
}

/// Cards of the sets met so far, by key; `V` is what the network adds to each.
pub struct Cards<V> { map: std::collections::HashMap<u64, u32, Same>, pub list: Vec<(Card, V)> }
#[derive(Default, Clone)]
pub struct Same;
pub struct SameH(u64);
impl std::hash::BuildHasher for Same { type Hasher = SameH; fn build_hasher(&self) -> SameH { SameH(0) } }
impl std::hash::Hasher for SameH { fn finish(&self) -> u64 { self.0 } fn write(&mut self, _: &[u8]) { unreachable!() } fn write_u64(&mut self, x: u64) { self.0 = x } }
impl<V> Cards<V> {
    pub fn new() -> Self { Cards { map: Default::default(), list: vec![] } }
    #[inline]
    pub fn get(&mut self, m: &Mon, f: impl FnOnce(&Mon) -> V) -> u32 {
        let k = key(m) ^ (m.vol.ability_suppressed as u64);
        if let Some(i) = self.map.get(&k) { return *i; }
        if self.list.len() > 60_000 { panic!("too many sets in one cache"); }
        let i = self.list.len() as u32; self.list.push((Card::new(m), f(m))); self.map.insert(k, i); i
    }
    pub fn full(&self) -> bool { self.list.len() > 40_000 }
}

pub const EMPTY: u8 = 255;

/// The position's facts: who stands where, what each can do to each.
pub struct Snap {
    /// Team index at each place (field slots 0, 1, then the bench), or EMPTY.
    pub at: [[u8; N]; 2],
    pub card: [[u32; N]; 2],
    pub spd: [[f32; N]; 2],
    /// Mean damage as a share of the target's current HP, by attacker, move and target place.
    pub hit: [[[[f32; N]; 4]; N]; 2],
    pub dynf: [[[f32; ND]; N]; 2],
    /// Best knock-out chance and total share of HP coming in from the foes on the field.
    pub threat: [[(f32, f32); N]; 2],
    pub best: [[[f32; N]; N]; 2],
}

#[inline]
fn ko(r: f32) -> f32 { if r <= 0.0 { 0.0 } else { ((1.0 - 0.925 / r) / 0.15).clamp(0.0, 1.0) } }

pub fn places(b: &Battle) -> [[u8; N]; 2] {
    let mut at = [[EMPTY; N]; 2];
    for s in 0..2 {
        let side = &b.sides[s];
        for k in 0..2 { let i = side.active[k]; if i != NONE && side.mons[i as usize].alive() { at[s][k] = i } }
        let mut n = 2;
        for i in 0..side.n as usize { if side.mons[i].alive() && side.active[0] != i as u8 && side.active[1] != i as u8 && n < N { at[s][n] = i as u8; n += 1 } }
    }
    at
}

pub fn snap<V>(b: &Battle, cards: &mut Cards<V>, f: impl Fn(&Mon) -> V) -> Snap {
    let at = places(b);
    let mut s = Snap { at, card: [[0; N]; 2], spd: [[0.0; N]; 2], hit: [[[[0.0; N]; 4]; N]; 2], dynf: [[[0.0; ND]; N]; 2], threat: [[(0.0, 0.0); N]; 2], best: [[[0.0; N]; N]; 2] };
    let live = Live::new(b);
    for t in 0..2 { for i in 0..N { if at[t][i] != EMPTY { let m = &b.sides[t].mons[at[t][i] as usize]; s.card[t][i] = cards.get(m, &f); s.spd[t][i] = speed(b, t, at[t][i] as usize); } } }
    let k = ids();
    let tr = b.field.trick_room > 0;
    let count = [0, 1].map(|t: usize| (at[t][0] != EMPTY) as usize + (at[t][1] != EMPTY) as usize);
    for t in 0..2 {
        let o = 1 - t;
        let wall = (0..2).any(|j| at[o][j] != EMPTY && cards.list[s.card[o][j] as usize].0.wall);
        for i in 0..N {
            if at[t][i] == EMPTY { continue; }
            let m = &b.sides[t].mons[at[t][i] as usize];
            let c = &cards.list[s.card[t][i] as usize].0;
            let v = &m.vol;
            let active = i < 2;
            let d = &mut s.dynf[t][i];
            let b1 = |x: bool| x as u8 as f32;
            let hp = m.hp_fraction();
            d[0] = hp; d[1] = b1(hp <= 0.5); d[2] = b1(hp <= 0.25); d[3] = b1(m.hp == m.maxhp); d[4] = b1(active); d[5] = b1(active && m.move_actions == 0);
            for j in 0..5 { d[6 + j] = m.boosts[j] as f32 / 3.0 } d[11] = m.boosts[5] as f32 / 3.0; d[12] = m.boosts[6] as f32 / 3.0;
            if m.status != Status::None { d[12 + m.status as usize] = 1.0; d[19] = m.status_turns.min(6) as f32 / 4.0; }
            d[20] = b1(m.item != NO_ITEM); d[21] = (s.spd[t][i] / 200.0).min(1.9); d[22] = b1(m.can_mega.is_some() && !b.sides[t].mega_used);
            if active {
                d[23] = v.substitute as f32 / m.maxhp as f32 * 4.0; d[24] = b1(v.confusion > 0); d[25] = v.taunt_turns as f32 / 3.0; d[26] = v.encore_turns as f32 / 3.0; d[27] = b1(v.disable_turns > 0);
                d[28] = b1(v.yawn > 0); d[29] = if v.perish > 0 { (4.0 - v.perish.min(4) as f32) / 3.0 + 0.3 } else { 0.0 }; d[30] = b1(v.leech_seed.is_some()); d[31] = b1(v.trapped || v.partial_trap > 0); d[32] = b1(v.charging.is_some()); d[33] = b1(v.recharge);
                d[34] = b1(v.choice_lock.is_some() && dex().item(m.item).is_choice); d[35] = b1(v.locked_move.is_some()); d[36] = (v.stall_counter as f32).log2() / 4.0 * b1(v.stall_active || v.stall_counter > 1); d[37] = b1(v.throat_chop > 0);
                d[38] = b1(v.salt_cure || v.curse); d[39] = b1(v.heal_block > 0); d[40] = b1(v.commanding || v.commanded.is_some()); d[41] = b1(v.focus_energy); d[43] = b1(v.flash_fire || v.charge);
                d[44] = b1(b.sides[t].wish[i].0 > 0); d[45] = b1(b.sides[t].future[i].0 > 0);
            }
            d[42] = b1((0..m.nmoves as usize).any(|j| m.pp[j] == 0)); d[46] = b1(if active { at[t][1 - i] == EMPTY } else { at[t][0] == EMPTY || at[t][1] == EMPTY });
            let locked = if v.choice_lock.is_some() && dex().item(m.item).is_choice { v.choice_lock } else if v.encore_turns > 0 { Some(m.moves[v.encore_move.min(3) as usize]) } else { None };
            for j in 0..N {
                if at[o][j] == EMPTY { continue; }
                let tm = &b.sides[o].mons[at[o][j] as usize];
                let tc = &cards.list[s.card[o][j] as usize].0;
                let full = tc.one_hit && tm.hp == tm.maxhp;
                let shp = tm.maxhp as f32 / tm.hp.max(1) as f32;
                let (mut best, mut bko, mut prio) = (0f32, 0f32, 0f32);
                for q in 0..m.nmoves as usize {
                    let a = &c.atk[q];
                    if !a.damaging || m.pp[q] == 0 || locked.map_or(false, |x| x != a.id) || ((a.id == k.m_fakeout || a.id == k.m_firstimpression) && m.move_actions > 0 && active) { continue; }
                    let two = count[o] > 1 || (a.hits_ally && count[t] > 1);
                    let mut r = damage(b, &live, a, c, m, tc, tm, o, two, (s.spd[t][i], s.spd[o][j])) * shp;
                    let mut pr = a.priority; if a.gale && m.hp == m.maxhp { pr += 1 }
                    if a.id == k.m_grassyglide && live.terrain == Terrain::Grassy && c.ground { pr += 1 }
                    if pr > 0 && (wall || (live.terrain == Terrain::Psychic && tc.ground)) { r = 0.0 }
                    if full && r >= 1.0 && !a.multi { r = 0.99 }
                    s.hit[t][i][q][j] = r;
                    let e = r * a.acc;
                    if e > best { best = e }
                    let kk = ko(r) * a.acc; if kk > bko { bko = kk }
                    if pr > 0 && r > prio { prio = r }
                }
                s.best[t][i][j] = best;
                let first = if s.spd[t][i] == s.spd[o][j] { 0.5 } else { b1((s.spd[t][i] > s.spd[o][j]) != tr) };
                let r0 = REL + j * 7;
                d[r0] = best.min(1.9); d[r0 + 1] = (best / shp).min(1.9); d[r0 + 2] = bko; d[r0 + 3] = prio.min(1.9); d[r0 + 4] = first;
            }
        }
    }
    for t in 0..2 { let o = 1 - t; for i in 0..N { if at[t][i] == EMPTY { continue; } for j in 0..N { if at[o][j] == EMPTY { continue; } let (x, y) = (s.dynf[o][j][REL + i * 7], s.dynf[o][j][REL + i * 7 + 2]); let d = &mut s.dynf[t][i]; d[REL + j * 7 + 5] = x; d[REL + j * 7 + 6] = y; if j < 2 { let z = &mut s.threat[t][i]; z.0 = z.0.max(y); z.1 += x; } } } }
    s
}

pub fn field_feats(b: &Battle, me: usize, o: &mut [f32; NF]) {
    *o = [0.0; NF];
    let f = &b.field;
    let b1 = |x: bool| x as u8 as f32;
    if f.weather != Weather::None { o[f.weather as usize - 1] = 1.0; o[4] = f.weather_turns as f32 / 5.0 }
    if f.terrain != Terrain::None { o[5 + f.terrain as usize - 1] = 1.0; o[9] = f.terrain_turns as f32 / 5.0 }
    o[10] = b1(f.trick_room > 0); o[11] = f.trick_room as f32 / 5.0; o[12] = b1(f.gravity > 0);
    for (x, s) in [me, 1 - me].into_iter().enumerate() {
        let z = 13 + x * 13; let sd = &b.sides[s]; let c = &sd.cond;
        o[z] = b1(c.tailwind > 0); o[z + 1] = c.tailwind as f32 / 4.0; o[z + 2] = c.reflect as f32 / 5.0; o[z + 3] = c.light_screen as f32 / 5.0; o[z + 4] = c.aurora_veil as f32 / 5.0; o[z + 5] = b1(c.safeguard > 0);
        o[z + 6] = b1(c.stealth_rock); o[z + 7] = c.spikes as f32 / 3.0; o[z + 8] = c.toxic_spikes as f32 / 2.0; o[z + 9] = b1(c.sticky_web); o[z + 10] = b1(sd.mega_used);
        o[z + 11] = b.pokemon_left(s) as f32 / N as f32;
        o[z + 12] = sd.mons[..sd.n as usize].iter().filter(|m| m.alive()).map(|m| m.hp_fraction()).sum::<f32>() / N as f32;
        for k in 0..2 { o[42 + x * 2 + k] = b1(b.request == RequestKind::Switch && b.switch_mask[s] >> k & 1 == 1) }
    }
    o[39] = (b.turn as f32 / 10.0).min(1.9); o[40] = b1(b.request == RequestKind::Switch); o[41] = b1(b.request == RequestKind::Switch && b.mid_turn);
    o[46] = b1(b.turn <= 1);
}

/// What an option's facts row says; returns the place of its target among (own 0..N, foe N..2N), or 255.
pub fn option_feats<V>(b: &Battle, s: &Snap, cards: &Cards<V>, side: usize, slot: usize, c: &SlotChoice, o: &mut [f32; NO]) -> (MoveId, u8) {
    *o = [0.0; NO];
    let k = ids();
    let foe = 1 - side;
    let b1 = |x: bool| x as u8 as f32;
    let tr = b.field.trick_room > 0;
    let me = s.at[side][slot];
    if me != EMPTY { let (x, y) = s.threat[side][slot]; o[26] = x.min(1.9); o[25] = y.min(1.9); o[27] = b.sides[side].mons[me as usize].hp_fraction(); }
    match *c {
        SlotChoice::Pass => { o[2] = 1.0; (0, 255) }
        SlotChoice::Switch(i) => {
            o[1] = 1.0;
            let m = &b.sides[side].mons[i as usize]; o[34] = m.hp_fraction();
            let Some(p) = (0..N).find(|&p| s.at[side][p] == i) else { return (0, 255) };
            for j in 0..2 { if s.at[foe][j] != EMPTY { o[35 + j] = s.best[foe][j][p].min(1.9); o[37 + j] = s.best[side][p][j].min(1.9); o[39] += 0.5 * b1((s.spd[side][p] > s.spd[foe][j]) != tr) } }
            (0, p as u8)
        }
        SlotChoice::Move { slot: q, target, mega } => {
            o[0] = 1.0; o[3] = b1(mega);
            if q >= 4 || me == EMPTY { o[4] = 1.0; return (k.m_struggle, 255); }
            let m = &b.sides[side].mons[me as usize];
            let card = &cards.list[s.card[side][slot] as usize].0;
            let a = &card.atk[q as usize];
            let mv = dex().mv(a.id);
            let ally = 1 - slot;
            o[9 + mv.category as usize] = 1.0; o[15] = a.acc;
            let mut pr = a.priority; if a.gale && m.hp == m.maxhp { pr += 1 } if a.id == k.m_grassyglide && b.field.terrain == Terrain::Grassy && card.ground { pr += 1 }
            o[19] = pr as f32 / 4.0;
            let mut tp = 255u8;
            if target > 0 { o[5] = 1.0; tp = N as u8 + (target as u8 - 1) } else if target < 0 { let x = (-target - 1) as usize; if x == slot { o[7] = 1.0 } else { o[6] = 1.0; tp = x as u8 } } else if a.spread { o[8] = 1.0 } else { o[7] = 1.0 }
            let hits = &s.hit[side][slot][q as usize];
            if a.spread || (target == 0 && a.damaging) { let (x, y) = (hits[0], hits[1]); let (x, y) = if x >= y { (x, y) } else { (y, x) }; o[12] = x.min(1.9); o[14] = ko(x) * a.acc; o[16] = y.min(1.9); o[17] = ko(y) * a.acc; }
            else if tp >= N as u8 && tp < N as u8 + 2 { let j = tp as usize - N; if s.at[foe][j] != EMPTY { let tm = &b.sides[foe].mons[s.at[foe][j] as usize]; let r = hits[j]; o[12] = r.min(1.9); o[13] = (r * tm.hp_fraction()).min(1.9); o[14] = ko(r) * a.acc; o[28] = tm.hp_fraction();
                o[29] = if s.at[side][ally] != EMPTY { s.best[side][ally][j].min(1.9) } else { 0.0 };
                let tc = &cards.list[s.card[foe][j] as usize].0; o[20] = b1(pr > 0 && ((b.field.terrain == Terrain::Psychic && tc.ground) || (0..2).any(|z| s.at[foe][z] != EMPTY && cards.list[s.card[foe][z] as usize].0.wall)) || (card.prankster && mv.is_status() && tm.has_type(Type::Dark)));
                o[21] = if pr != 0 { b1(pr > 0) } else if s.spd[side][slot] == s.spd[foe][j] { 0.5 } else { b1((s.spd[side][slot] > s.spd[foe][j]) != tr) };
                o[22] = tc.eff[a.typ as usize] / 2.0; o[31] = b1(mv.is_status() && mv.status.is_some() && tm.status != Status::None); } }
            if (a.hits_ally || tp == ally as u8) && a.damaging && s.at[side][ally] != EMPTY {
                let tm = &b.sides[side].mons[s.at[side][ally] as usize]; let tc = &cards.list[s.card[side][ally] as usize].0;
                o[18] = (damage(b, &Live::new(b), a, card, m, tc, tm, side, a.hits_ally, (s.spd[side][slot], s.spd[side][ally])) * tm.maxhp as f32 / tm.hp.max(1) as f32).min(1.9);
            }
            if tp == 255 { let n = (0..2).filter(|&j| s.at[foe][j] != EMPTY).count().max(1) as f32; o[21] = (0..2).filter(|&j| s.at[foe][j] != EMPTY && ((s.spd[side][slot] > s.spd[foe][j]) != tr || pr > 0)).count() as f32 / n; }
            o[23] = b1(mv.stalling); o[24] = if mv.stalling { 1.0 / m.vol.stall_counter.max(1) as f32 } else { 0.0 };
            let c = &b.sides[side].cond;
            let sc = mv.side_condition.as_deref().unwrap_or("");
            o[32] = b1((sc == "tailwind" && c.tailwind > 0) || (sc == "reflect" && c.reflect > 0) || (sc == "lightscreen" && c.light_screen > 0) || (sc == "auroraveil" && c.aurora_veil > 0) || (mv.pseudo_weather.as_deref() == Some("trickroom") && tr)
                || mv.weather.as_deref().map_or(false, |w| Weather::parse(w) == b.field.weather) || mv.terrain.as_deref().map_or(false, |w| Terrain::parse(w) == b.field.terrain));
            o[33] = b1(m.move_actions == 0);
            (a.id, tp)
        }
    }
}
