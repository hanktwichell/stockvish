//! Damage: Showdown's getDamage and modifyDamage with the Champions mod's changes.

use super::{apply_mod, chain, modv, Ctx, M1};
use crate::dex::*;
use crate::ids::ids;
use crate::state::*;

/// A move as it is being used (Showdown's ActiveMove): type and power after modifications.
#[derive(Copy, Clone, Debug)]
pub struct ActiveMove {
    pub id: MoveId,
    pub typ: Type,
    pub category: Category,
    pub base_power: u16,
    pub priority: i8,
    pub target: Target,
    pub flags: u32,
    pub spread_hit: bool,
    /// Parental Bond made it hit twice (the second hit at a quarter).
    pub parental_bond: bool,
    /// A Normal Gem was used up for this move (the 'gem' volatile).
    pub gem: bool,
    pub hit: u8,
    /// Set by -ate abilities (Pixilate etc.): x1.2 power.
    pub type_changer: bool,
    pub prankster: bool,
    pub ignore_immunity: bool,
    /// Scrappy's or Mind's Eye's onModifyMove: Normal and Fighting hit Ghosts for the rest of the move
    pub scrappy: bool,
    pub will_crit: bool,
    pub sheer_force: bool,
    pub infiltrates: bool,
    /// Piercing Drill / Unseen Fist broke these targets' Protect (bit side*2+slot: hit data, per target)
    pub z_broken: u8,
    pub stellar: bool,
    /// Showdown's move.totalDamage: damage dealt by the hit loop.
    pub total_damage: u32,
    /// Bounced by Magic Bounce / Magic Coat (can't be bounced again).
    pub bounced: bool,
    /// `move.accuracy = true` set mid-move (Flash Fire's TryHit): the other targets can't be missed.
    pub always_hit: bool,
    /// Fling: the item thrown (set at PrepareHit; NO_ITEM otherwise).
    pub fling: ItemId,
    /// Beat Up: the base power of each hit (one per healthy party member, Showdown's side order).
    pub beat_up: [u8; 6],
}

impl ActiveMove {
    pub fn new(id: MoveId) -> ActiveMove {
        let m = dex().mv(id);
        ActiveMove {
            id,
            typ: m.typ,
            category: m.category,
            base_power: m.base_power,
            priority: m.priority,
            target: m.target,
            flags: m.flags,
            spread_hit: false,
            parental_bond: false,
            gem: false,
            hit: 1,
            type_changer: false,
            prankster: false,
            ignore_immunity: m.ignore_immunity.unwrap_or(m.category == Category::Status),
            scrappy: false,
            will_crit: m.will_crit,
            sheer_force: false,
            infiltrates: false,
            z_broken: 0,
            stellar: false,
            total_damage: 0,
            bounced: false,
            always_hit: false,
            fling: NO_ITEM,
            beat_up: [0; 6],
        }
    }
    pub fn data(&self) -> &'static MoveData {
        dex().mv(self.id)
    }
    pub fn has(&self, f: u32) -> bool {
        self.flags & f != 0
    }
}

/// Result of a damage calculation for one target.
#[derive(Copy, Clone, Debug)]
pub struct DamageResult {
    pub damage: u32,
    pub crit: bool,
    pub type_mod: i8,
}

impl Battle {
    /// Showdown's runImmunity for a damaging move: type chart immunity, Ground vs ungrounded.
    pub fn move_immune(&self, src: Pos, target: Pos, am: &ActiveMove) -> bool {
        let k = ids();
        if am.typ == Type::Ground {
            // runImmunity: for Ground only isGrounded counts (a grounded Flying type is hit)
            return !self.is_grounded_vs(target, src, am.id) && am.id != k.m_thousandarrows && !am.ignore_immunity;
        }
        if am.ignore_immunity {
            return false;
        }
        let m = self.m(target);
        let sa = self.ability(src);
        // (set on the move: a Scrappy user that Mummy changes after the first hit keeps hitting the Ghost)
        let scrappy = (am.scrappy || sa == k.a_scrappy || sa == k.a_mindseye) && matches!(am.typ, Type::Normal | Type::Fighting);
        for t in m.cur_types() {
            if t == Type::Typeless {
                continue;
            }
            if scrappy && t == Type::Ghost {
                continue;
            }
            if dex().type_mod(am.typ, t).is_none() {
                return true;
            }
        }
        false
    }

    /// Mimikyu's Disguise still up against this move (not behind a substitute; Mold Breaker ignores it).
    pub fn disguise_intact(&self, target: Pos, src: Pos, am: &ActiveMove) -> bool {
        let k = ids();
        let m = self.m(target);
        if m.species != k.s_mimikyu || m.vol.disguise_busted || self.target_ability(target, src, am.id) != k.a_disguise {
            return false;
        }
        let behind_sub = m.vol.substitute > 0 && !am.has(flags::BYPASSSUB) && !am.infiltrates && target != src;
        !behind_sub
    }

    /// Effectiveness (Showdown's typeMod, clamped -6..6), with Freeze-Dry and Tar Shot.
    pub fn effectiveness(&self, target: Pos, am: &ActiveMove) -> i8 {
        let k = ids();
        let m = self.m(target);
        let mut total = 0i8;
        for t in m.cur_types() {
            if t == Type::Typeless {
                continue;
            }
            let e = dex().type_mod(am.typ, t).unwrap_or(0);
            total += e;
            if am.id == k.m_flyingpress {
                total += dex().type_mod(Type::Flying, t).unwrap_or(0);
            }
            if am.id == k.m_freezedry && t == Type::Water {
                total += 2; // -1 (resisted) becomes +1
            }
        }
        // Iron Ball's onEffectiveness: a Ground move is neutral on a Flying type it grounds (every type's 0)
        if am.typ == Type::Ground && m.has_type(Type::Flying) && self.item(target) == k.i_ironball
            && !(m.vol.ingrain || m.vol.smack_down || self.field.gravity > 0)
        {
            total = 0;
        }
        if m.vol.tar_shot && am.typ == Type::Fire {
            total += 1;
        }
        total.clamp(-6, 6)
    }

    /// Base power after the move's own callback (Showdown's basePowerCallback).
    pub fn base_power(&self, src: Pos, target: Pos, am: &ActiveMove) -> u32 {
        let k = ids();
        let s = self.m(src);
        let t = self.m(target);
        let id = am.id;
        let bp = am.base_power as u32;
        if !dex().mv(id).bp_callback && id != k.m_weatherball && id != k.m_terrainpulse {
            return bp;
        }
        if id == k.m_round {
            return if s.vol.round_boost { bp * 2 } else { bp };
        }
        if id == k.m_beatup {
            return am.beat_up[(am.hit.max(1) - 1).min(5) as usize].max(1) as u32;
        }
        if id == k.m_lastrespects {
            return 50 + 50 * (self.sides[src.side as usize].fainted_total as u32).min(100);
        }
        if id == k.m_lowkick || id == k.m_grassknot {
            let w = self.weight_vs(target, Some((src, id)));
            return if w >= 2000 { 120 } else if w >= 1000 { 100 } else if w >= 500 { 80 } else if w >= 250 { 60 } else if w >= 100 { 40 } else { 20 };
        }
        if id == k.m_heatcrash || id == k.m_heavyslam {
            let r = self.weight(src) / self.weight_vs(target, Some((src, id))).max(1);
            return if r >= 5 { 120 } else if r >= 4 { 100 } else if r >= 3 { 80 } else if r >= 2 { 60 } else { 40 };
        }
        if id == k.m_eruption || id == k.m_waterspout || id == k.m_dragonenergy {
            return (bp * s.hp as u32 / s.maxhp as u32).max(1);
        }
        if id == k.m_acrobatics {
            return if self.m(src).item == NO_ITEM { bp * 2 } else { bp };
        }
        if id == k.m_stompingtantrum || id == k.m_temperflare {
            return if s.move_last_turn_failed { bp * 2 } else { bp };
        }
        if id == k.m_ragefist {
            return (50 + 50 * s.times_attacked as u32).min(350);
        }
        if id == k.m_tripleaxel {
            return 20 * am.hit as u32;
        }
        if id == k.m_triplekick {
            return 10 * am.hit as u32;
        }
        if id == k.m_hex || id == k.m_infernalparade {
            return if t.status != Status::None || t.ability == k.a_comatose { bp * 2 } else { bp };
        }
        if id == k.m_brine {
            return if t.hp as u32 * 2 <= t.maxhp as u32 { bp * 2 } else { bp };
        }
        if id == k.m_storedpower || id == k.m_powertrip {
            let pos: u32 = s.boosts.iter().filter(|&&b| b > 0).map(|&b| b as u32).sum();
            return bp + 20 * pos;
        }
        if id == k.m_reversal || id == k.m_flail {
            let r = 48 * s.hp as u32 / s.maxhp as u32;
            return if r < 2 { 200 } else if r < 5 { 150 } else if r < 10 { 100 } else if r < 17 { 80 } else if r < 33 { 40 } else { 20 };
        }
        if id == k.m_gyroball {
            let p = 25 * self.speed(target) / self.speed(src).max(1) + 1;
            return p.min(150);
        }
        if id == k.m_electroball {
            let r = self.speed(src) / self.speed(target).max(1);
            return match r {
                0 => 40,
                1 => 60,
                2 => 80,
                3 => 120,
                _ => 150,
            };
        }
        if id == k.m_crushgrip || id == k.m_wringout || id == k.m_hardpress {
            // Showdown: floor(floor((max * (100 * floor(hp * 4096 / maxhp)) + 2047) / 4096) / 100) || 1
            let max: u64 = if id == k.m_hardpress { 100 } else { 120 };
            let r = (t.hp as u64 * 4096) / (t.maxhp as u64).max(1);
            return (((max * 100 * r + 2047) / 4096) / 100).max(1) as u32;
        }
        if id == k.m_boltbeak || id == k.m_fishiousrend {
            return if t.move_this_turn.is_none() || t.newly_switched { bp * 2 } else { bp };
        }
        if id == k.m_payback {
            return if t.newly_switched || self.queued_move(target).is_some() { bp } else { bp * 2 };
        }
        if id == k.m_spitup {
            return s.vol.stockpile as u32 * 100;
        }
        if id == k.m_avalanche || id == k.m_revenge {
            // damaged by this target this turn (Showdown's attackedBy)
            let bit = 1u16 << (target.side as u16 * 6 + t.team_index as u16);
            return if s.hurt_by & bit != 0 { bp * 2 } else { bp };
        }
        if id == k.m_assurance {
            return if t.hurt_this_turn { bp * 2 } else { bp };
        }
        if id == k.m_weatherball {
            return if self.move_weather(src, src) != Weather::None { 100 } else { bp };
        }
        if id == k.m_terrainpulse {
            return if self.field.terrain != Terrain::None && self.is_grounded(src) { 100 } else { bp };
        }
        if id == k.m_fling {
            return dex().item(s.item).fling_bp as u32;
        }
        if id == k.m_risingvoltage {
            return if self.field.terrain == Terrain::Electric && self.is_grounded(target) { bp * 2 } else { bp };
        }
        bp
    }

    pub fn weight(&self, p: Pos) -> u32 {
        self.weight_vs(p, None)
    }

    /// getWeight during a move: the target's Heavy Metal / Light Metal (breakable) don't count against Mold Breaker.
    pub fn weight_vs(&self, p: Pos, by: Option<(Pos, MoveId)>) -> u32 {
        let m = self.m(p);
        let k = ids();
        let mut w = m.weight_hg;
        let a = match by {
            Some((src, mid)) if src != p => self.target_ability(p, src, mid),
            _ => self.ability(p),
        };
        if a == k.a_heavymetal {
            w *= 2;
        } else if a == k.a_lightmetal {
            w /= 2;
        }
        w.max(1)
    }

    /// Showdown's BasePower event modifiers, chained.
    fn base_power_mod(&self, src: Pos, target: Pos, am: &ActiveMove, bp: u32, all_out: bool) -> u32 {
        let k = ids();
        let d = dex();
        let mv = d.mv(am.id);
        let s = self.m(src);
        let t = self.m(target);
        let sa = self.ability(src);
        let mut m = M1;
        // Showdown's BasePower handlers run by priority (highest first); the move's own onBasePower has priority 0,
        // so it comes last. Fickle Beam's "All Out" doubles exactly, so its place doesn't change the rounding.
        if all_out {
            m = chain(m, 2 * M1);
        }
        // 30
        if sa == k.a_technician && bp <= 60 {
            m = chain(m, modv(1.5));
        }
        // 24
        if sa == k.a_rivalry && matches!(s.gender, 'M' | 'F') && matches!(t.gender, 'M' | 'F') {
            m = chain(m, if s.gender == t.gender { modv(1.25) } else { modv(0.75) });
        }
        // 23: the -ate abilities (gone if the user lost the ability mid-move: Mummy after Double Hit's first hit),
        // Iron Fist, Reckless, Punching Glove
        if am.type_changer && (sa == k.a_pixilate || sa == k.a_aerilate || sa == k.a_refrigerate || sa == k.a_galvanize || sa == k.a_dragonize) {
            m = chain(m, 4915);
        }
        if sa == k.a_ironfist && am.has(flags::PUNCH) {
            m = chain(m, 4915);
        }
        if sa == k.a_reckless && (mv.recoil.is_some() || mv.has_crash_damage) {
            m = chain(m, 4915);
        }
        let it = self.item(src);
        if it == k.i_punchingglove && am.has(flags::PUNCH) {
            m = chain(m, 4506);
        }
        // 22: Steely Spirit (the user's own and its ally's), Battery, Power Spot
        if s.vol.steelyspirit_self(sa, am) {
            m = chain(m, modv(1.5));
        }
        if let Some(a) = self.ally_alive(src) {
            let aa = self.ability(a);
            if aa == k.a_steelyspirit && am.typ == Type::Steel {
                m = chain(m, modv(1.5));
            }
            if aa == k.a_battery && am.category == Category::Special {
                m = chain(m, 5325);
            }
            if aa == k.a_powerspot {
                m = chain(m, 5325);
            }
        }
        // 21
        if sa == k.a_supremeoverlord && s.vol.fallen > 0 {
            m = chain(m, [4096, 4506, 4915, 5325, 5734, 6144][s.vol.fallen.min(5) as usize]);
        }
        if sa == k.a_toughclaws && am.has(flags::CONTACT) && it != k.i_protectivepads {
            m = chain(m, 5325);
        }
        if sa == k.a_sheerforce && am.sheer_force {
            m = chain(m, 5325);
        }
        if sa == k.a_sandforce && self.weather() == Weather::Sand && matches!(am.typ, Type::Rock | Type::Ground | Type::Steel) {
            m = chain(m, 5325);
        }
        if sa == k.a_analytic && self.moved_last(src) {
            m = chain(m, 5325);
        }
        // 20: Fairy / Dark Aura (any active Pokémon)
        let fairy = am.typ == Type::Fairy && self.active_alive().any(|p| self.ability(p) == k.a_fairyaura);
        let dark = am.typ == Type::Dark && self.active_alive().any(|p| self.ability(p) == k.a_darkaura);
        if fairy || dark {
            let broken = self.active_alive().any(|p| self.ability(p) == k.a_aurabreak);
            m = chain(m, if broken { 3072 } else { 5448 });
        }
        // 19 (Champions Toxic Boost: physical x2 while poisoned)
        if sa == k.a_strongjaw && am.has(flags::BITE) {
            m = chain(m, modv(1.5));
        }
        if sa == k.a_megalauncher && am.has(flags::PULSE) {
            m = chain(m, modv(1.5));
        }
        if sa == k.a_sharpness && am.has(flags::SLICING) {
            m = chain(m, modv(1.5));
        }
        if sa == k.a_toxicboost && matches!(s.status, Status::Psn | Status::Tox) && am.category == Category::Physical {
            m = chain(m, 2 * M1);
        }
        if sa == k.a_flareboost && s.status == Status::Brn && am.category == Category::Special {
            m = chain(m, modv(1.5));
        }
        // 17: the target's Dry Skin
        let ta = self.target_ability(target, src, am.id);
        if ta == k.a_dryskin && am.typ == Type::Fire {
            m = chain(m, 5120);
        }
        // 16, 15: items
        if it == k.i_muscleband && am.category == Category::Physical {
            m = chain(m, 4505);
        }
        if it == k.i_wiseglasses && am.category == Category::Special {
            m = chain(m, 4505);
        }
        if it != NO_ITEM && type_boost_item(it) == Some(am.typ) {
            m = chain(m, 4915);
        }
        // 14: the 'gem' volatile (a Normal Gem used up this turn by this or an earlier move of the user)
        if am.gem || (s.vol.gem && !self.future_src_inactive) {
            m = chain(m, 5325);
        }
        // 10: Helping Hand
        for _ in 0..s.vol.helping_hand {
            m = chain(m, modv(1.5));
        }
        // 9: Charge
        if s.vol.charge && am.typ == Type::Electric {
            m = chain(m, 2 * M1);
        }
        // 7: Punk Rock
        if sa == k.a_punkrock && am.has(flags::SOUND) {
            m = chain(m, 5325);
        }
        // 6: terrain (Grassy Terrain's halving of Earthquake and Bulldoze, not against a semi-invulnerable target;
        // a Mold Breaker user's target counts as grounded through Levitate)
        match self.field.terrain {
            // (Electric and Psychic Terrain leave out a semi-invulnerable attacker: a Future Sight landing while
            // its user is underwater; Grassy Terrain doesn't)
            Terrain::Electric if am.typ == Type::Electric && self.is_grounded(src) && !self.semi_inv(src) => m = chain(m, 5325),
            Terrain::Grassy if am.typ == Type::Grass && self.is_grounded(src) => m = chain(m, 5325),
            Terrain::Psychic if am.typ == Type::Psychic && self.is_grounded(src) && !self.semi_inv(src) => m = chain(m, 5325),
            Terrain::Misty if am.typ == Type::Dragon && self.is_grounded_vs(target, src, am.id) && !self.semi_inv(target) => m = chain(m, 2048),
            _ => {}
        }
        let semi = t.vol.charging.map_or(false, |(cm, _)| super::moves::two_turn(cm) == Some(true));
        if self.field.terrain == Terrain::Grassy && (am.id == k.m_earthquake || am.id == k.m_bulldoze) && self.is_grounded_vs(target, src, am.id) && !semi {
            m = chain(m, 2048);
        }
        // 0: the move's own onBasePower
        if am.id == k.m_facade && s.status != Status::None && s.status != Status::Slp {
            m = chain(m, 2 * M1);
        }
        if (am.id == k.m_venoshock || am.id == k.m_barbbarrage) && matches!(t.status, Status::Psn | Status::Tox) {
            m = chain(m, 2 * M1);
        }
        if am.id == k.m_lashout && s.stats_lowered_this_turn {
            m = chain(m, 2 * M1);
        }
        if am.id == k.m_knockoff && self.item_removable(target) {
            m = chain(m, modv(1.5));
        }
        if am.id == k.m_gravapple && self.field.gravity > 0 {
            m = chain(m, modv(1.5));
        }
        if am.id == k.m_expandingforce && self.field.terrain == Terrain::Psychic && self.is_grounded(src) {
            m = chain(m, modv(1.5));
        }
        if am.id == k.m_psyblade && self.field.terrain == Terrain::Electric {
            m = chain(m, modv(1.5));
        }
        if am.id == k.m_mistyexplosion && self.field.terrain == Terrain::Misty && self.is_grounded(src) {
            m = chain(m, modv(1.5));
        }
        if (am.id == k.m_solarbeam || am.id == k.m_solarblade) && matches!(self.move_weather(src, src), Weather::Rain | Weather::Sand | Weather::Snow) {
            m = chain(m, modv(0.5));
        }
        if (am.id == k.m_collisioncourse || am.id == k.m_electrodrift) && self.effectiveness(target, am) > 0 {
            m = chain(m, 5461);
        }
        let _ = t;
        apply_mod(bp, m)
    }

    fn moved_last(&self, src: Pos) -> bool {
        // Analytic: no other active Pokémon still to move this turn.
        let q = &self.queue[..self.qlen as usize];
        // (getAllActive leaves out a Pokémon that fainted before its turn came)
        !q.iter().any(|a| {
            a.kind == crate::state::ActionKind::Move
                && !(a.side == src.side && a.slot == src.slot)
                && self.is_active_alive(Pos { side: a.side, slot: a.slot })
        })
    }

    /// The attacking or defending stat with boosts and Showdown's Modify* event handlers.
    fn calc_stat(&self, p: Pos, stat: usize, boost: i8) -> u32 {
        let m = self.m(p);
        let mut s = m.stats[stat] as u32;
        if self.field.wonder_room > 0 {
            if stat == DEF {
                s = m.stats[SPD] as u32;
            } else if stat == SPD {
                s = m.stats[DEF] as u32;
            }
        }
        Battle::boost_mult(s, boost)
    }

    /// getDamage for one target. Returns None when the move does no damage (immune / zero power).
    pub fn get_damage(&mut self, cx: &mut Ctx, src: Pos, target: Pos, am: &ActiveMove) -> Option<DamageResult> {
        let k = ids();
        let d = dex();
        let mv = d.mv(am.id);
        if self.move_immune(src, target, am) {
            return None;
        }
        // Counter / Mirror Coat: twice the damage taken; Metal Burst / Comeuppance: 1.5 times (at least 1)
        if am.id == k.m_counter || am.id == k.m_mirrorcoat {
            let v = &self.m(src).vol;
            let h = if am.id == k.m_counter { v.counter_hit } else { v.mirror_coat_hit };
            let d = h.map_or(0, |h| 2 * h.1 as u32).max(1);
            return Some(DamageResult { damage: d, crit: false, type_mod: 0 });
        }
        if am.id == k.m_metalburst || am.id == k.m_comeuppance {
            let d = self.m(src).vol.last_foe_hit.map_or(0, |h| h.1 as u32 * 3 / 2).max(1);
            return Some(DamageResult { damage: d, crit: false, type_mod: 0 });
        }
        if mv.ohko {
            return Some(DamageResult { damage: self.m(target).maxhp as u32, crit: false, type_mod: 0 });
        }
        // fixed damage
        if mv.level_damage || am.id == k.m_seismictoss || am.id == k.m_nightshade {
            return Some(DamageResult { damage: self.m(src).level as u32, crit: false, type_mod: 0 });
        }
        if let Some(fd) = mv.fixed_damage {
            return Some(DamageResult { damage: fd as u32, crit: false, type_mod: 0 });
        }
        if am.id == k.m_superfang || am.id == k.m_ruination || am.id == k.m_naturesmadness {
            return Some(DamageResult { damage: (self.m(target).hp as u32 / 2).max(1), crit: false, type_mod: 0 });
        }
        if am.id == k.m_finalgambit {
            // damageCallback: the user faints first (it is queued before the target), dealing its HP
            let d = self.m(src).hp as u32;
            self.faint_queue_push(src);
            return Some(DamageResult { damage: d, crit: false, type_mod: 0 });
        }
        if am.id == k.m_endeavor {
            let (sh, th) = (self.m(src).hp as u32, self.m(target).hp as u32);
            if th <= sh {
                return None;
            }
            return Some(DamageResult { damage: th - sh, crit: false, type_mod: 0 });
        }
        let mut bp = self.base_power(src, target, am);
        if bp == 0 {
            return None;
        }
        // crit
        let s = *self.m(src);
        let t = *self.m(target);
        let mut crit_ratio = mv.crit_ratio as i32;
        if s.vol.focus_energy {
            crit_ratio += 2;
        }
        if s.vol.dragon_cheer {
            crit_ratio += if s.has_type(Type::Dragon) { 2 } else { 1 };
        }
        let sa = self.ability(src);
        if sa == k.a_superluck {
            crit_ratio += 1;
        }
        let it = self.item(src);
        if it == k.i_scopelens {
            crit_ratio += 1;
        }
        if it == k.i_leek && matches!(dex().sp(s.species).base_species.as_str(), "farfetchd" | "sirfetchd") {
            crit_ratio += 2;
        }
        if sa == k.a_merciless && matches!(t.status, Status::Psn | Status::Tox) {
            crit_ratio = 5;
        }
        let crit_ratio = crit_ratio.clamp(0, 4) as usize;
        let mut crit = am.will_crit || s.vol.laser_focus > 0;
        if !crit && crit_ratio > 0 {
            let mult = [0u32, 24, 8, 2, 1][crit_ratio];
            crit = cx.chance(1, mult);
        }
        if crit {
            let ta = self.target_ability(target, src, am.id);
            if ta == k.a_battlearmor || ta == k.a_shellarmor || self.sides[target.side as usize].cond.lucky_chant > 0 {
                crit = false;
            }
            if self.disguise_intact(target, src, am) {
                crit = false;
            }
        }
        let all_out = am.id == k.m_ficklebeam && cx.chance(3, 10);
        if all_out {
            cx.add(|| format!("|-activate|{}|move: Fickle Beam", self.ident(src)));
        }
        bp = self.base_power_mod(src, target, am, bp, all_out).max(1);

        // stats
        let physical = am.category == Category::Physical;
        let mut atk_stat = mv.override_offensive_stat.unwrap_or(if physical { ATK } else { SPA });
        // Wonder Room's onModifyMove: a defensive offensive stat (Body Press) becomes the other one, which
        // calculateStat then swaps back: Def itself, with Sp. Def's boosts
        if self.field.wonder_room > 0 && mv.override_offensive_stat.is_some() {
            if atk_stat == DEF {
                atk_stat = SPD;
            } else if atk_stat == SPD {
                atk_stat = DEF;
            }
        }
        let def_stat = mv.override_defensive_stat.unwrap_or(if physical { DEF } else { SPD });
        let attacker = if mv.override_offensive_target { target } else { src };
        let mut atk_boost = self.m(attacker).boosts[atk_stat - 1];
        let mut def_boost = t.boosts[def_stat - 1];
        let ta = self.target_ability(target, src, am.id);
        if ta == k.a_unaware {
            atk_boost = 0;
        }
        // (a user at 0 HP, Misty Explosion's or Self-Destruct's, has no onAny handlers: its Unaware is gone)
        if (sa == k.a_unaware && self.m(src).hp > 0) || mv.ignore_defensive {
            def_boost = 0;
        }
        if crit {
            atk_boost = atk_boost.max(0);
            def_boost = def_boost.min(0);
        }
        let mut attack = self.calc_stat(attacker, atk_stat, atk_boost);
        let mut defense = self.calc_stat(target, def_stat, def_boost);

        // ModifyAtk / ModifySpA (attacker's, then target's onSourceModify*)
        let mut am_ = M1;
        let atk_is_physical = physical; // Showdown re-maps attackStat to atk/spa by category for the event
        // Stakeout: x2 against a target that came in this turn
        if sa == k.a_stakeout && t.active_turns == 0 {
            am_ = chain(am_, 2 * M1);
        }
        if atk_is_physical {
            if sa == k.a_slowstart && s.vol.slow_start > 0 {
                am_ = chain(am_, modv(0.5));
            }
            if sa == k.a_hugepower || sa == k.a_purepower {
                am_ = chain(am_, 2 * M1);
            }
            if sa == k.a_guts && s.status != Status::None {
                am_ = chain(am_, modv(1.5));
            }
            // Hustle's onModifyAtk returns this.modify(atk, 1.5): the stat itself, rounded before the chained
            // modifiers (Choice Band) are applied
            if sa == k.a_hustle {
                attack = apply_mod(attack, modv(1.5));
            }
            if it == k.i_choiceband {
                am_ = chain(am_, modv(1.5));
            }
            if sa == k.a_gorillatactics {
                am_ = chain(am_, modv(1.5));
            }
        } else {
            if it == k.i_choicespecs {
                am_ = chain(am_, modv(1.5));
            }
            // Plus / Minus: with an ally that has either
            if (sa == k.a_plus || sa == k.a_minus)
                && self.ally_alive(attacker).map_or(false, |q| matches!(self.ability(q), x if x == k.a_plus || x == k.a_minus))
            {
                am_ = chain(am_, modv(1.5));
            }
            if sa == k.a_solarpower && self.weather_for(src) == Weather::Sun {
                am_ = chain(am_, modv(1.5));
            }
        }
        if (sa == k.a_blaze && am.typ == Type::Fire)
            || (sa == k.a_torrent && am.typ == Type::Water)
            || (sa == k.a_overgrow && am.typ == Type::Grass)
            || (sa == k.a_swarm && am.typ == Type::Bug)
        {
            if s.hp as u32 * 3 <= s.maxhp as u32 {
                am_ = chain(am_, modv(1.5));
            }
        }
        if (s.vol.flash_fire && am.typ == Type::Fire) || (sa == k.a_firemane && am.typ == Type::Fire) {
            am_ = chain(am_, modv(1.5));
        }
        // type-boosting abilities that modify the attacking stat (Showdown's onModifyAtk / onModifySpA)
        if (sa == k.a_steelworker && am.typ == Type::Steel)
            || (sa == k.a_dragonsmaw && am.typ == Type::Dragon)
            || (sa == k.a_rockypayload && am.typ == Type::Rock)
        {
            am_ = chain(am_, modv(1.5));
        }
        if sa == k.a_transistor && am.typ == Type::Electric {
            am_ = chain(am_, 5325);
        }
        if sa == k.a_waterbubble && am.typ == Type::Water {
            am_ = chain(am_, 2 * M1);
        }
        if it == k.i_lightball && dex().sp(s.species).base_species == "pikachu" {
            am_ = chain(am_, 2 * M1);
        }
        if sa == k.a_defeatist && s.hp as u32 * 2 <= s.maxhp as u32 {
            am_ = chain(am_, modv(0.5));
        }
        if (ta == k.a_thickfat) && matches!(am.typ, Type::Fire | Type::Ice) {
            am_ = chain(am_, modv(0.5));
        }
        // Heatproof: onSourceModifyAtk / SpA (not a base power modifier)
        if ta == k.a_heatproof && am.typ == Type::Fire {
            am_ = chain(am_, modv(0.5));
        }
        if ta == k.a_waterbubble && am.typ == Type::Fire {
            am_ = chain(am_, modv(0.5));
        }
        if ta == k.a_purifyingsalt && am.typ == Type::Ghost {
            am_ = chain(am_, modv(0.5));
        }
        if am_ != M1 {
            attack = apply_mod(attack, am_);
        }
        // ModifyDef / ModifySpD
        let mut dm = M1;
        let tit = self.item(target);
        let def_is_physical = def_stat == DEF;
        if def_is_physical {
            // (Mega Sol: while its user moves, every effectiveWeather() check reads sun)
            // Snow's and Sandstorm's onModifyDef / SpD return this.modify(stat, 1.5): the stat itself, rounded
            // before the chained modifiers (Assault Vest) are applied
            if self.weather() == Weather::Snow && t.has_type(Type::Ice) && self.ability(src) != k.a_megasol {
                defense = apply_mod(defense, modv(1.5));
            }
            if ta == k.a_marvelscale && t.status != Status::None {
                dm = chain(dm, modv(1.5));
            }
            if ta == k.a_furcoat {
                dm = chain(dm, 2 * M1);
            }
            if ta == k.a_grasspelt && self.field.terrain == Terrain::Grassy {
                dm = chain(dm, modv(1.5));
            }
        } else {
            if self.weather() == Weather::Sand && t.has_type(Type::Rock) && self.ability(src) != k.a_megasol {
                defense = apply_mod(defense, modv(1.5));
            }
            if tit == k.i_assaultvest {
                dm = chain(dm, modv(1.5));
            }
        }
        if dm != M1 {
            defense = apply_mod(defense, dm);
        }
        let level = s.level as u32;
        let base = ((2 * level / 5 + 2) * bp * attack / defense.max(1)) / 50;
        let (dmg, tm) = self.modify_damage(cx, src, target, am, base, crit);
        Some(DamageResult { damage: dmg, crit, type_mod: tm })
    }

    fn modify_damage(&mut self, cx: &mut Ctx, src: Pos, target: Pos, am: &ActiveMove, base: u32, crit: bool) -> (u32, i8) {
        let k = ids();
        let mut dmg = base + 2;
        if am.spread_hit {
            dmg = apply_mod(dmg, 3072);
        } else if am.parental_bond && am.hit > 1 {
            dmg = apply_mod(dmg, 1024);
        }
        // weather (Mega Sol: the user's moves act as in sun)
        let sa = self.ability(src);
        let mut w = self.weather_for(target);
        if sa == k.a_megasol {
            w = Weather::Sun;
        }
        match w {
            Weather::Sun if am.typ == Type::Fire => dmg = apply_mod(dmg, modv(1.5)),
            Weather::Sun if am.id == k.m_hydrosteam => dmg = apply_mod(dmg, modv(1.5)),
            Weather::Sun if am.typ == Type::Water => dmg = apply_mod(dmg, modv(0.5)),
            Weather::Rain if am.typ == Type::Water => dmg = apply_mod(dmg, modv(1.5)),
            Weather::Rain if am.typ == Type::Fire => dmg = apply_mod(dmg, modv(0.5)),
            _ => {}
        }
        if crit {
            dmg = dmg * 3 / 2;
        }
        // random roll
        dmg = dmg * (100 - cx.random(16)) / 100;
        // STAB
        let s = self.m(src);
        if am.typ != Type::Typeless && s.has_type(am.typ) {
            let stab = if sa == k.a_adaptability { 2 * M1 } else { modv(1.5) };
            dmg = apply_mod(dmg, stab);
        }
        // effectiveness (an intact Disguise takes the hit as neutral)
        let tm = if self.disguise_intact(target, src, am) { 0 } else { self.effectiveness(target, am) };
        if tm > 0 {
            for _ in 0..tm {
                dmg *= 2;
            }
        } else if tm < 0 {
            for _ in 0..(-tm) {
                dmg /= 2;
            }
        }
        // burn
        if s.status == Status::Brn && am.category == Category::Physical && sa != k.a_guts && am.id != k.m_facade {
            dmg = apply_mod(dmg, modv(0.5));
        }
        // ModifyDamage event
        let mut m = M1;
        let t = *self.m(target);
        let ta = self.target_ability(target, src, am.id);
        let tside = &self.sides[target.side as usize];
        let infiltrator = sa == k.a_infiltrator;
        if !crit && !infiltrator {
            let screen = if am.category == Category::Physical { tside.cond.reflect > 0 } else { tside.cond.light_screen > 0 };
            if screen || tside.cond.aurora_veil > 0 {
                // screens cut an ally's hits too (Showdown: target !== source)
                if am.category != Category::Status && src != target {
                    m = chain(m, 2732);
                }
            }
        }
        // the semi-invulnerable states' onSourceModifyDamage: Earthquake into Dig, Surf / Whirlpool into Dive
        if let Some((cm, _)) = t.vol.charging {
            if (cm == k.m_dig && am.id == k.m_earthquake) || (cm == k.m_dive && (am.id == k.m_surf || am.id == k.m_whirlpool)) {
                m = chain(m, 2 * M1);
            }
        }
        // Minimize's onSourceModifyDamage: moves with the minimize flag do double
        if t.vol.minimize && minimize_flag(am.id) {
            m = chain(m, 2 * M1);
        }
        if (ta == k.a_multiscale || ta == k.a_shadowshield) && t.hp == t.maxhp {
            m = chain(m, 2048);
        }
        if (ta == k.a_filter || ta == k.a_solidrock || ta == k.a_prismarmor) && tm > 0 {
            m = chain(m, 3072);
        }
        if ta == k.a_fluffy {
            if am.has(flags::CONTACT) {
                m = chain(m, 2048);
            }
            if am.typ == Type::Fire {
                m = chain(m, 2 * M1);
            }
        }
        if ta == k.a_icescales && am.category == Category::Special {
            m = chain(m, 2048);
        }
        if ta == k.a_punkrock && am.has(flags::SOUND) {
            m = chain(m, 2048);
        }
        if ta == k.a_auraguard && am.has(flags::CONTACT) {
            m = chain(m, 2048);
        }
        // (an inactive Future Sight user borrowing the target's ally's slot: the ally moved out still guards)
        let displaced = self.future_displaced.filter(|&(q, _)| q.side == target.side && q != target);
        if let Some((q, ti)) = displaced {
            let dm = &self.sides[q.side as usize].mons[ti as usize];
            if dm.hp > 0 && dm.ability == k.a_friendguard && !dm.vol.ability_suppressed {
                m = chain(m, 3072);
            }
        } else if let Some(a) = self.ally_alive(target) {
            if self.ability(a) == k.a_friendguard && !self.ability_ignored(a, Some(src), Some(am.id)) {
                m = chain(m, 3072);
            }
        }
        if t.vol.glaive_rush > 0 {
            m = chain(m, 2 * M1);
        }
        if sa == k.a_sniper && crit {
            m = chain(m, modv(1.5));
        }
        if sa == k.a_tintedlens && tm < 0 {
            m = chain(m, 2 * M1);
        }
        let it = self.item(src);
        if it == k.i_lifeorb {
            m = chain(m, 5324);
        }
        if it == k.i_expertbelt && tm > 0 {
            m = chain(m, 4915);
        }
        if it == k.i_metronome {
            const MODS: [u32; 6] = [4096, 4915, 5734, 6553, 7372, 8192];
            m = chain(m, MODS[self.m(src).vol.metro_n.min(5) as usize]);
        }
        // resist berries
        let tit = self.item(target);
        let hits_sub = self.m(target).vol.substitute > 0 && !am.has(flags::BYPASSSUB) && !am.infiltrates;
        if tit != NO_ITEM && src != target && !hits_sub {
            if let Some(bt) = resist_berry(tit) {
                let unnerved = self.foes_alive(target).any(|q| self.ability(q) == k.a_unnerve);
                if bt == am.typ && (tm > 0 || bt == Type::Normal) && !unnerved && am.category != Category::Status {
                    // (Ripen's onEatItem marks it: its own handler below halves the hit again)
                    m = chain(m, 2048);
                    cx.add(|| format!("|-enditem|{}|{}|[eat]", self.ident(target), dex().item(tit).name));
                    self.consume_item(cx, target);
                }
            }
        }
        // Ripen's onSourceModifyDamage (priority -1): a resist berry eaten earlier halves this hit
        if src != target && self.m(target).vol.berry_weaken && self.ability(target) == k.a_ripen {
            self.mm(target).vol.berry_weaken = false;
            m = chain(m, 2048);
        }
        if m != M1 {
            dmg = apply_mod(dmg, m);
        }
        if am.z_broken & (1 << (target.side * 2 + target.slot)) != 0 {
            dmg = apply_mod(dmg, 1024);
        }
        dmg &= 0xFFFF;
        (dmg.max(1), tm)
    }
}

trait SteelySelf {
    fn steelyspirit_self(&self, sa: AbilityId, am: &ActiveMove) -> bool;
}
impl SteelySelf for Volatiles {
    fn steelyspirit_self(&self, sa: AbilityId, am: &ActiveMove) -> bool {
        sa == ids().a_steelyspirit && am.typ == Type::Steel
    }
}

/// Type-boosting held items (x1.2).
pub fn type_boost_item(it: ItemId) -> Option<Type> {
    let k = ids();
    let table = [
        (k.i_charcoal, Type::Fire),
        (k.i_mysticwater, Type::Water),
        (k.i_miracleseed, Type::Grass),
        (k.i_magnet, Type::Electric),
        (k.i_nevermeltice, Type::Ice),
        (k.i_blackbelt, Type::Fighting),
        (k.i_poisonbarb, Type::Poison),
        (k.i_softsand, Type::Ground),
        (k.i_sharpbeak, Type::Flying),
        (k.i_twistedspoon, Type::Psychic),
        (k.i_silverpowder, Type::Bug),
        (k.i_hardstone, Type::Rock),
        (k.i_spelltag, Type::Ghost),
        (k.i_dragonfang, Type::Dragon),
        (k.i_blackglasses, Type::Dark),
        (k.i_metalcoat, Type::Steel),
        (k.i_silkscarf, Type::Normal),
        (k.i_fairyfeather, Type::Fairy),
    ];
    table.iter().find(|(i, _)| *i == it).map(|(_, t)| *t)
}

/// Type-resist berries: halve a super-effective hit of their type (Chilan: any Normal hit).
pub fn resist_berry(it: ItemId) -> Option<Type> {
    let k = ids();
    let table = [
        (k.i_occaberry, Type::Fire),
        (k.i_passhoberry, Type::Water),
        (k.i_wacanberry, Type::Electric),
        (k.i_rindoberry, Type::Grass),
        (k.i_yacheberry, Type::Ice),
        (k.i_chopleberry, Type::Fighting),
        (k.i_kebiaberry, Type::Poison),
        (k.i_shucaberry, Type::Ground),
        (k.i_cobaberry, Type::Flying),
        (k.i_payapaberry, Type::Psychic),
        (k.i_tangaberry, Type::Bug),
        (k.i_chartiberry, Type::Rock),
        (k.i_kasibberry, Type::Ghost),
        (k.i_habanberry, Type::Dragon),
        (k.i_colburberry, Type::Dark),
        (k.i_babiriberry, Type::Steel),
        (k.i_roseliberry, Type::Fairy),
        (k.i_chilanberry, Type::Normal),
    ];
    table.iter().find(|(i, _)| *i == it).map(|(_, t)| *t)
}

/// Moves with Showdown's `minimize` flag: double damage and sure to hit against a Minimized target.
pub fn minimize_flag(id: MoveId) -> bool {
    let k = ids();
    [k.m_bodyslam, k.m_dragonrush, k.m_flyingpress, k.m_heatcrash, k.m_heavyslam, k.m_steamroller, k.m_stomp, k.m_supercellslam]
        .contains(&id)
}
