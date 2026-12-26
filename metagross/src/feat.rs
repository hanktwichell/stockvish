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

/// What the simulator says each of the attacker's moves does to the target with a middle roll and no critical hit:
/// the damage, and a bit per move that does any. The scratch battle may be changed by the asking (a berry eaten).
fn raw_hits(sc: &mut Battle, a: Pos, t: Pos, spread_foes: bool) -> ([u32; 4], u8) {
    let mut out = ([0u32; 4], 0u8);
    let m = *sc.m(a);
    let mut rng = FixedRng { f: 0.5 };
    for k in 0..m.nmoves as usize {
        let mv = dex().mv(m.moves[k]);
        if mv.category == Category::Status || m.pp[k] == 0 { continue; }
        let mut am = active_move(sc, a, m.moves[k]);
        am.spread_hit = spread_foes && matches!(mv.target, Target::AllAdjacentFoes | Target::AllAdjacent);
        let mut cx = Ctx::new(&mut rng);
        let Some(r) = sc.get_damage(&mut cx, a, t, &am) else { continue };
        out.0[k] = r.damage;
        out.1 |= 1 << k;
    }
    out
}

/// The damages as shares of the target's HP (`hp`: as it was before the asking, at least 1).
fn shares(m: &Mon, hp: f32, raw: &([u32; 4], u8)) -> [f32; 4] {
    let mut out = [0f32; 4];
    for k in 0..m.nmoves as usize {
        if raw.1 & (1 << k) == 0 { continue; }
        let n = match dex().mv(m.moves[k]).multihit { Some((lo, hi)) if lo == hi => lo as f32, Some(_) => 3.0, None => 1.0 };
        out[k] = (raw.0[k] as f32 * n / hp).min(4.0);
    }
    out
}

/// Damage of each of the attacker's moves on the target with a middle roll and no critical hit, as a share of the target's HP now.
fn hits(sc: &mut Battle, a: Pos, t: Pos, spread_foes: bool) -> [f32; 4] {
    let hp = sc.m(t).hp.max(1) as f32;
    let m = *sc.m(a);
    let raw = raw_hits(sc, a, t, spread_foes);
    shares(&m, hp, &raw)
}

/// The table worked out afresh, every number asked of the simulator: the reference that `damage_table` must equal.
pub fn damage_table_plain(b: &Battle, at: &[[u8; 4]; 2]) -> [[[[f32; 4]; 4]; 4]; 2] {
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

/// [side][attacker's place][move][target's place on the other side]. Bench against bench is left at zero.
///
/// The same numbers as `damage_table_plain`, remembered per pair of Pokémon (`memo`): most of a search's positions
/// ask again what an earlier one asked. `MG_NOMEMO=1` turns the memory off.
pub fn damage_table(b: &Battle, at: &[[u8; 4]; 2]) -> [[[[f32; 4]; 4]; 4]; 2] {
    if memo::off() { return damage_table_plain(b, at); }
    memo::table(b, at)
}

/// The memory of damage numbers.
///
/// A pair's four numbers depend on much of the battle (both Pokémon, their partners' abilities, the field, the
/// screens, the queue) but not on most of what changes from one position of a search to the next: exact HP, PP, turn
/// counters, what was last used. The key is a 128-bit hash of
/// - the attacker and the target, byte for byte, and the battle outside the twelve Pokémon, byte for byte, with only
///   those fields blanked or reduced that the simulator's damage code never reads or reads through a test (HP: none,
///   a third, half, full; counters: zero or not). A field of the simulator that is not in those lists is in the key;
/// - of every other Pokémon what the damage code reads of a bystander: whether it is alive, its ability and whether
///   that is suppressed or it is transformed (the auras, Friend Guard, Plus, Cloud Nine, Unnerve, the queue);
/// - who stands where in the battle as the simulator would be asked (the pair's bench Pokémon in slot 0).
/// Moves whose power is a formula of HP or reads the turn's records (Eruption, Payback, Rage Fist...) add the exact
/// HP of the pair and those records of everyone.
///
/// Both lists were checked against every function `get_damage` can reach in `engine/src/sim` (the names of the
/// blanked fields appear in none of them; no call there hands a third Pokémon to anything but `ability` and
/// `is_active_alive`). They hold for the simulator as it is: after a change to its damage code, run
/// `bench check NET TEAMS` (old against new, number for number) before trusting the memory again.
///
/// The asking can change the scratch battle (a berry that weakens the hit is eaten, Final Gambit queues a faint),
/// and the plain table lets such a change act on the numbers after it. A pair is remembered only if the battle is
/// byte for byte as before afterwards; from the first change on, the active pairs of that position are worked out
/// plainly on the changed battle, as before.
pub mod memo {
    use super::*;
    use std::cell::{Cell, RefCell};
    use std::mem::{offset_of, size_of, size_of_val};

    pub fn off() -> bool { OFF.with(|o| { if o.get() == 2 { o.set(std::env::var("MG_NOMEMO").is_ok() as u8) } o.get() == 1 }) }
    /// Turns the memory off or on for this thread (measurements).
    pub fn set_off(off: bool) { OFF.with(|o| o.set(off as u8)) }

    const BITS: usize = 16;
    #[derive(Copy, Clone)]
    struct Entry { k: (u64, u64), dmg: [u32; 4], some: u8, used: bool }
    thread_local! {
        static TABLE: RefCell<Vec<Entry>> = const { RefCell::new(Vec::new()) };
        static HITS: Cell<(u64, u64)> = const { Cell::new((0, 0)) };
        static OFF: Cell<u8> = const { Cell::new(2) };
    }
    /// (pairs found in the memory, pairs worked out) on this thread so far.
    pub fn stats() -> (u64, u64) { HITS.with(|h| h.get()) }
    pub fn clear() { TABLE.with(|t| t.borrow_mut().clear()); HITS.with(|h| h.set((0, 0))) }

    #[inline(always)]
    fn mum(a: u64, b: u64) -> u64 { let r = (a as u128).wrapping_mul(b as u128); (r as u64) ^ ((r >> 64) as u64) }
    const K: [u64; 4] = [0xa076_1d64_78bd_642f, 0xe703_7ed1_a0b4_28db, 0x8ebc_6af0_9c88_c6e3, 0x5899_65cc_7537_4cc3];
    /// Two hashes of a buffer whose length is a multiple of 16.
    #[inline]
    fn hash(buf: &[u8]) -> (u64, u64) {
        let (mut h1, mut h2) = (K[0] ^ buf.len() as u64, K[1]);
        for c in buf.chunks_exact(16) {
            let x = u64::from_le_bytes(c[..8].try_into().unwrap());
            let y = u64::from_le_bytes(c[8..].try_into().unwrap());
            h1 = mum(x ^ h1 ^ K[2], y ^ K[3]);
            h2 = mum(y ^ h2 ^ K[0], x ^ K[1]).rotate_left(17) ^ x;
        }
        (h1, h2)
    }
    #[inline(always)]
    fn fold(k: (u64, u64), h: (u64, u64), tag: u64) -> (u64, u64) { (mum(k.0 ^ h.0 ^ K[1], h.1 ^ tag ^ K[2]), mum(k.1 ^ h.1 ^ K[3], k.0 ^ h.0.rotate_left(29) ^ tag.wrapping_mul(K[0]))) }

    const MON: usize = size_of::<Mon>();
    const MB: usize = (MON + 15) / 16 * 16;
    const REST: usize = size_of::<Battle>() - 12 * MON;
    const RB: usize = (REST + 15) / 16 * 16;

    /// Moves whose damage is a formula of exact HP, or reads what happened this turn or earlier (who was hit, what
    /// failed, how many fainted). A Pokémon that has one puts the exact HP of the pair and those records in its keys.
    fn special_moves() -> &'static [bool] {
        static T: std::sync::OnceLock<Vec<bool>> = std::sync::OnceLock::new();
        T.get_or_init(|| {
            let k = ids();
            let l = [k.m_eruption, k.m_waterspout, k.m_dragonenergy, k.m_brine, k.m_reversal, k.m_flail, k.m_crushgrip, k.m_wringout, k.m_hardpress, k.m_superfang, k.m_ruination, k.m_naturesmadness, k.m_finalgambit, k.m_endeavor,
                k.m_stompingtantrum, k.m_temperflare, k.m_ragefist, k.m_boltbeak, k.m_fishiousrend, k.m_payback, k.m_avalanche, k.m_revenge, k.m_assurance, k.m_lastrespects, k.m_lashout, k.m_counter, k.m_mirrorcoat, k.m_metalburst, k.m_comeuppance];
            (0..dex().moves.len()).map(|i| l.contains(&(i as MoveId))).collect()
        })
    }

    /// A Pokémon's bytes with what the damage code cannot tell apart made equal. (`active` is put back by the caller, as it stands in the scratch battle.)
    /// Second result: the records that only the special moves read, hashed apart.
    fn mon_hash(m: &Mon) -> ((u64, u64), (u64, u64)) {
        let mut buf = [0u8; MB];
        // SAFETY: Mon is plain old data; its bytes (padding included, which every copy of a battle carries along) are only hashed.
        unsafe { std::ptr::copy_nonoverlapping(m as *const Mon as *const u8, buf.as_mut_ptr(), MON) }
        macro_rules! zero { ($($f:tt)+) => {{ let o = offset_of!(Mon, $($f)+); let n = size_of_val(&m.$($f)+); buf[o..o + n].fill(0); }} }
        // read by the special moves only
        let mut tr = [0u8; 32];
        let mut n = 0;
        macro_rules! track { ($($f:tt)+) => {{ let o = offset_of!(Mon, $($f)+); let l = size_of_val(&m.$($f)+); tr[n..n + l].copy_from_slice(&buf[o..o + l]); n += l; buf[o..o + l].fill(0); }} }
        track!(move_this_turn); track!(times_attacked); track!(newly_switched); track!(hurt_this_turn); track!(hurt_by); track!(move_last_turn_failed);
        track!(stats_lowered_this_turn); track!(vol.last_foe_hit); track!(vol.mirror_coat_hit); track!(vol.counter_hit);
        let _ = n;
        // never read by the damage code
        zero!(last_move); zero!(last_move_loc); zero!(move_actions); zero!(ability_order); zero!(status_turns); zero!(hurt_hp); zero!(last_damage_taken);
        zero!(faint_speed); zero!(faint_seq); zero!(faint_status); zero!(move_this_turn_failed); zero!(move_this_turn_ok); zero!(move_last_turn_ok);
        zero!(stats_raised_this_turn); zero!(started); zero!(switch_flag); zero!(switch_by_move); zero!(force_switch); zero!(used_item_this_turn);
        zero!(ate_berry); zero!(last_item); zero!(can_mega); zero!(own_sleep);
        zero!(vol.stall_counter); zero!(vol.stall_active); zero!(vol.moves_used); zero!(vol.last_used_type); zero!(vol.older_foe_hits); zero!(vol.metro_off);
        zero!(vol.metro_last); zero!(vol.choice_lock); zero!(vol.encore_turns); zero!(vol.encore_move); zero!(vol.taunt_turns); zero!(vol.disable_turns);
        zero!(vol.disable_move); zero!(vol.confusion); zero!(vol.perish); zero!(vol.throat_chop); zero!(vol.recharge); zero!(vol.recharge_left);
        zero!(vol.protect); zero!(vol.yawn); zero!(vol.flinch); zero!(vol.partial_trap);
        // read through a test, or put back by the caller
        zero!(hp); zero!(pp); zero!(active); zero!(active_turns);
        // HP as the tests of the damage code see it: none, at most a third (Blaze), at most half (Defeatist), full (Multiscale)
        let (hp, mx) = (m.hp as u32, m.maxhp as u32);
        buf[offset_of!(Mon, hp)] = if hp == 0 { 0 } else if hp * 3 <= mx { 1 } else if hp * 2 <= mx { 2 } else if hp < mx { 3 } else { 4 };
        let o = offset_of!(Mon, pp);
        for q in 0..4 { buf[o + q] = (m.pp[q] > 0) as u8 }
        buf[offset_of!(Mon, active_turns)] = (m.active_turns > 0) as u8;
        (hash(&buf), hash(&tr))
    }

    /// The battle outside the twelve Pokémon, likewise. (Who stands where is put back by the caller.)
    fn rest_hash(b: &Battle) -> (u64, u64) {
        let mut buf = [0u8; RB];
        let p = b as *const Battle as *const u8;
        let so = size_of::<Side>();
        let m0 = offset_of!(Battle, sides) + offset_of!(Side, mons);
        let m1 = m0 + so;
        // SAFETY: as in `mon_hash`; the three ranges are the battle without the two `mons` arrays.
        unsafe {
            std::ptr::copy_nonoverlapping(p, buf.as_mut_ptr(), m0);
            std::ptr::copy_nonoverlapping(p.add(m0 + 6 * MON), buf.as_mut_ptr().add(m0), m1 - m0 - 6 * MON);
            std::ptr::copy_nonoverlapping(p.add(m1 + 6 * MON), buf.as_mut_ptr().add(m1 - 6 * MON), size_of::<Battle>() - m1 - 6 * MON);
        }
        let at = |o: usize| if o < m0 { o } else if o < m1 { o - 6 * MON } else { o - 12 * MON };
        macro_rules! zero { ($($f:tt)+) => {{ let o = at(offset_of!(Battle, $($f)+)); let n = size_of_val(&b.$($f)+); buf[o..o + n].fill(0); }} }
        macro_rules! some { ($($f:tt)+) => {{ let o = at(offset_of!(Battle, $($f)+)); buf[o] = (b.$($f)+ > 0) as u8; }} }
        zero!(turn); zero!(last_move); zero!(active_move); zero!(last_am); zero!(residual_status); zero!(residual_terrain); zero!(faint_counter); zero!(ability_order);
        zero!(switch_mask); zero!(mid_turn); zero!(move_not_fail); zero!(move_try_ok); zero!(last_breaker); zero!(request);
        zero!(field.weather_turns); zero!(field.terrain_turns); zero!(field.trick_room); zero!(field.fairy_lock);
        some!(field.gravity); some!(field.magic_room); some!(field.wonder_room);
        // actions beyond the queue's length are leftovers
        let (q0, qs) = (at(offset_of!(Battle, queue)), size_of::<Action>());
        buf[q0 + (b.qlen as usize).min(MAX_QUEUE) * qs..q0 + MAX_QUEUE * qs].fill(0);
        for s in 0..2 {
            let base = offset_of!(Battle, sides) + s * so;
            macro_rules! szero { ($($f:tt)+) => {{ let o = at(base + offset_of!(Side, $($f)+)); let n = size_of_val(&b.sides[s].$($f)+); buf[o..o + n].fill(0); }} }
            macro_rules! ssome { ($($f:tt)+) => {{ let o = at(base + offset_of!(Side, $($f)+)); buf[o] = (b.sides[s].$($f)+ > 0) as u8; }} }
            szero!(order); szero!(active); szero!(wish); szero!(healing_wish); szero!(future); szero!(cond.safeguard); szero!(cond.mist);
            szero!(mega_used); szero!(fainted_last_turn); szero!(fainted_this_turn);
            // Last Respects: with the special moves
            szero!(fainted_total);
            ssome!(cond.tailwind); ssome!(cond.reflect); ssome!(cond.light_screen); ssome!(cond.aurora_veil); ssome!(cond.lucky_chant);
        }
        hash(&buf)
    }

    fn same(x: &Battle, y: &Battle) -> bool {
        // SAFETY: two battles compared as bytes; `x` was copied from `y` as bytes, so padding agrees unless something was written.
        unsafe { std::slice::from_raw_parts(x as *const Battle as *const u8, size_of::<Battle>()) == std::slice::from_raw_parts(y as *const Battle as *const u8, size_of::<Battle>()) }
    }
    fn copy(b: &Battle) -> Battle {
        let mut x = std::mem::MaybeUninit::<Battle>::uninit();
        // SAFETY: a byte copy of a `Copy` value.
        unsafe { std::ptr::copy_nonoverlapping(b as *const Battle, x.as_mut_ptr(), 1); x.assume_init() }
    }

    pub fn table(b: &Battle, at: &[[u8; 4]; 2]) -> [[[[f32; 4]; 4]; 4]; 2] {
        let mut d = [[[[0f32; 4]; 4]; 4]; 2];
        let rest = rest_hash(b);
        let spm = special_moves();
        let mut mh = [[(0u64, 0u64); 6]; 2];
        let mut exact = [[false; 6]; 2];
        let mut by = [[0u64; 6]; 2];
        // the records of everyone, for the pairs whose attacker has a special move
        let mut records = (b.sides[0].fainted_total as u64, b.sides[1].fainted_total as u64);
        for s in 0..2 { for i in 0..(b.sides[s].n as usize).min(6) {
            let m = &b.sides[s].mons[i];
            let (h, tr) = mon_hash(m);
            mh[s][i] = h;
            by[s][i] = (m.hp > 0) as u64 | (m.fainted as u64) << 1 | (m.vol.ability_suppressed as u64) << 2 | (m.transformed.is_some() as u64) << 3 | (m.ability as u64) << 8;
            records = fold(records, tr, 0x33);
            exact[s][i] = (0..m.nmoves as usize).any(|q| spm.get(m.moves[q] as usize).copied().unwrap_or(true));
        } }
        // The battle as asked: `put` = (side, team index) of a bench Pokémon standing in slot 0 of its side, or nobody.
        let config = |put: Option<(usize, u8)>| {
            let mut k = rest;
            for s in 0..2 {
                let side = &b.sides[s];
                let mut act = side.active;
                let mut out = NONE;
                if let Some((ps, pi)) = put { if ps == s { out = act[0]; act[0] = pi } }
                k = fold(k, (act[0] as u64, act[1] as u64), 0x51);
                for i in 0..(side.n as usize).min(6) {
                    let on = if put == Some((s, i as u8)) { true } else if out == i as u8 { false } else { side.mons[i].active };
                    k = fold(k, (by[s][i], on as u64), 0x52);
                }
            }
            k
        };
        let plain = config(None);
        let mut placed = [[None; 6]; 2];
        let mut shared: Option<Battle> = None;
        let mut clean = true;
        let mut sc: Option<Battle> = None;
        let (mut nh, mut nm) = (0u64, 0u64);
        TABLE.with(|tb| {
            let mut tb = tb.borrow_mut();
            if tb.is_empty() { tb.resize(1 << BITS, Entry { k: (0, 0), dmg: [0; 4], some: 0, used: false }) }
            for s in 0..2 {
                let o = 1 - s;
                let two = at[o][0] != EMPTY && at[o][1] != EMPTY;
                for i in 0..4 {
                    if at[s][i] == EMPTY { continue; }
                    for j in 0..4 {
                        if at[o][j] == EMPTY || (i >= 2 && j >= 2) { continue; }
                        let (ai, ti) = (at[s][i], at[o][j]);
                        let (am, tm) = (&b.sides[s].mons[ai as usize], &b.sides[o].mons[ti as usize]);
                        let field = i < 2 && j < 2;
                        if field && !clean {
                            let h = hits(shared.as_mut().unwrap(), Pos::new(s, i), Pos::new(o, j), two);
                            for k in 0..4 { d[s][i][k][j] = h[k] }
                            continue;
                        }
                        let (a, t) = (Pos::new(s, if i < 2 { i } else { 0 }), Pos::new(o, if j < 2 { j } else { 0 }));
                        let cfg = if field { plain } else { let (ps, pi) = if i >= 2 { (s, ai) } else { (o, ti) }; *placed[ps][pi as usize].get_or_insert_with(|| config(Some((ps, pi)))) };
                        let mut key = fold(cfg, (a.side as u64 * 2 + a.slot as u64, t.side as u64 * 2 + t.slot as u64), two as u64 + 0x77);
                        key = fold(fold(key, mh[s][ai as usize], 0x53), mh[o][ti as usize], 0x54);
                        if exact[s][ai as usize] { key = fold(fold(key, (am.hp as u64, tm.hp as u64), 0x99), records, 0xbb) }
                        let e = &mut tb[(key.0 >> (64 - BITS)) as usize];
                        let hp = tm.hp.max(1) as f32;
                        if e.used && e.k == key {
                            nh += 1;
                            let h = shares(am, hp, &(e.dmg, e.some));
                            for k in 0..4 { d[s][i][k][j] = h[k] }
                            continue;
                        }
                        nm += 1;
                        let raw;
                        if field {
                            let sh = shared.get_or_insert_with(|| copy(b));
                            raw = raw_hits(sh, a, t, two);
                            if same(sh, b) { *e = Entry { k: key, dmg: raw.0, some: raw.1, used: true } } else { clean = false }
                        } else {
                            let x = sc.get_or_insert_with(|| copy(b));
                            let (ps, pi) = if i >= 2 { (s, ai) } else { (o, ti) };
                            let old = x.sides[ps].active[0];
                            let p = place(x, ps, pi);
                            debug_assert!(p == if i >= 2 { a } else { t });
                            raw = raw_hits(x, a, t, two);
                            // back as it was
                            let side = &mut x.sides[ps];
                            side.mons[pi as usize].active = b.sides[ps].mons[pi as usize].active;
                            side.active[0] = old;
                            if old != NONE { side.mons[old as usize].active = b.sides[ps].mons[old as usize].active }
                            if same(x, b) { *e = Entry { k: key, dmg: raw.0, some: raw.1, used: true } } else { sc = None }
                        }
                        let h = shares(am, hp, &raw);
                        for k in 0..4 { d[s][i][k][j] = h[k] }
                    }
                }
            }
        });
        HITS.with(|h| { let v = h.get(); h.set((v.0 + nh, v.1 + nm)) });
        d
    }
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
