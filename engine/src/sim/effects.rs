//! Abilities, items, statuses, boosts, HP changes: Showdown's event handlers written out.

use super::{apply_mod, chain, modv, Ctx, M1};
use crate::dex::*;
use crate::ids::ids;
use crate::state::*;

/// What caused a boost (Showdown's `effect` argument), for the handlers that care.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum BoostEffect {
    Move(MoveId),
    Intimidate,
    MirrorArmor,
    Item,
    MirrorHerb,
    Opportunist,
    Other,
}

/// Who caused an HP change or boost, for the handlers that care.
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Cause {
    Move(Pos, MoveId),
    Ability(Pos),
    Item,
    Status,
    Weather,
    /// A confusion self-hit: Showdown gives it effectType Move (Magic Guard lets it through; Sturdy and Focus
    /// Sash apply).
    Confusion,
    Other,
}

impl Battle {
    // ------------------------------------------------------------------ queries

    /// The ability that is in effect (Gastro Acid suppresses; Neutralizing Gas is unobtainable here).
    #[inline]
    pub fn ability(&self, p: Pos) -> AbilityId {
        let m = self.m(p);
        // ignoringAbility: suppressed, or a notransform ability on a transformed Pokemon
        if m.vol.ability_suppressed || (m.transformed.is_some() && dex().ability(m.ability).no_transform) {
            NO_ABILITY
        } else {
            m.ability
        }
    }
    #[inline]
    pub fn has_ability(&self, p: Pos, a: AbilityId) -> bool {
        self.mon(p).is_some() && self.ability(p) == a
    }
    /// The held item that is in effect (Magic Room, Klutz).
    #[inline]
    pub fn item(&self, p: Pos) -> ItemId {
        let m = self.m(p);
        if self.field.magic_room > 0 || (m.ability == ids().a_klutz && !m.vol.ability_suppressed) {
            NO_ITEM
        } else {
            m.item
        }
    }
    /// Showdown's ignoringItem: Magic Room or Klutz (an item's own events are suppressed).
    pub fn ignoring_item(&self, p: Pos) -> bool {
        let m = self.m(p);
        self.field.magic_room > 0 || (m.ability == ids().a_klutz && !m.vol.ability_suppressed)
    }
    #[inline]
    pub fn has_item(&self, p: Pos, i: ItemId) -> bool {
        self.mon(p).is_some() && self.item(p) == i
    }

    /// Whether the active move ignores the target's ability (Mold Breaker and co. against breakable abilities).
    pub fn ability_ignored(&self, target: Pos, by: Option<Pos>, mv: Option<MoveId>) -> bool {
        let Some(src) = by else { return false };
        if src == target {
            return false;
        }
        let k = ids();
        let a = self.ability(target);
        if a == NO_ABILITY || !dex().ability(a).breakable {
            return false;
        }
        let sa = self.ability(src);
        if sa == k.a_moldbreaker || sa == k.a_teravolt || sa == k.a_turboblaze || self.move_breaker == Some(src) {
            return true;
        }
        if let Some(m) = mv {
            if dex().mv(m).ignore_ability || (m == k.m_round && self.m(src).vol.round_ignore) {
                return true;
            }
        }
        false
    }

    /// Effective ability of `target` when hit by a move from `src` (NO_ABILITY if ignored).
    /// Showdown's isSemiInvulnerable: in the air, underground or underwater, or vanished (a charging Fly, Bounce, Dig,
    /// Dive, Phantom Force or Shadow Force).
    pub fn semi_inv(&self, p: Pos) -> bool {
        self.mon(p).and_then(|m| m.vol.charging).map_or(false, |(cm, _)| super::moves::two_turn(cm) == Some(true))
    }

    pub fn target_ability(&self, target: Pos, src: Pos, mv: MoveId) -> AbilityId {
        if self.ability_ignored(target, Some(src), Some(mv)) {
            NO_ABILITY
        } else {
            self.ability(target)
        }
    }

    /// Showdown's isGrounded (Fly doesn't count: a Ground move's immunity check ignores it).
    pub fn is_grounded_raw(&self, p: Pos) -> bool {
        let m = self.m(p);
        let k = ids();
        if self.field.gravity > 0 || m.vol.smack_down || m.vol.ingrain {
            return true;
        }
        if self.item(p) == k.i_ironball {
            return true;
        }
        if m.has_type(Type::Flying) {
            return false;
        }
        if self.ability(p) == k.a_levitate || self.ability(p) == k.a_eelevate {
            return false;
        }
        if self.item(p) == k.i_airballoon || m.vol.magnet_rise > 0 {
            return false;
        }
        true
    }

    /// Grounded for field effects: a Pokémon in the air from Fly or Bounce is also out of reach (Showdown checks
    /// isSemiInvulnerable beside isGrounded there).
    pub fn is_grounded(&self, p: Pos) -> bool {
        let k = ids();
        self.is_grounded_raw(p) && !self.m(p).vol.charging.map_or(false, |(mv, _)| mv == k.m_fly || mv == k.m_bounce)
    }

    /// Grounded for a move that might ignore Levitate (Mold Breaker attacker).
    pub fn is_grounded_vs(&self, p: Pos, src: Pos, mv: MoveId) -> bool {
        if self.is_grounded_raw(p) {
            return true;
        }
        let m = self.m(p);
        let k = ids();
        // Levitate (breakable) is ignored by Mold Breaker; Flying type, Air Balloon are not.
        if (self.ability(p) == k.a_levitate || self.ability(p) == k.a_eelevate) && self.ability_ignored(p, Some(src), Some(mv)) {
            return !m.has_type(Type::Flying) && self.item(p) != k.i_airballoon && m.vol.magnet_rise == 0;
        }
        false
    }

    pub fn weather(&self) -> Weather {
        // Cloud Nine / Air Lock suppress weather effects while active.
        let k = ids();
        for p in Battle::all_positions() {
            if let Some(m) = self.mon(p) {
                if m.alive() && !m.vol.ability_suppressed && (m.ability == k.a_cloudnine || m.ability == k.a_airlock) {
                    return Weather::None;
                }
            }
        }
        self.field.weather
    }

    /// Weather as it affects this Pokémon (Utility Umbrella ignores sun and rain).
    /// Pokemon.effectiveWeather() during `user`'s move: Mega Sol makes it sun for the user's moves.
    pub fn move_weather(&self, user: Pos, p: Pos) -> Weather {
        if self.mon(user).is_some() && self.ability(user) == ids().a_megasol {
            return Weather::Sun;
        }
        self.weather_for(p)
    }

    pub fn weather_for(&self, p: Pos) -> Weather {
        let w = self.weather();
        if matches!(w, Weather::Sun | Weather::Rain) && self.has_item(p, ids().i_utilityumbrella) {
            return Weather::None;
        }
        w
    }

    /// Type effectiveness exponent (Showdown's typeMod) of a move type against the target, or None if immune
    /// by type chart. Does not include abilities (Levitate and co. are checked separately).
    pub fn type_mod(&self, mtype: Type, target: Pos) -> Option<i8> {
        let d = dex();
        let m = self.m(target);
        let mut total = 0i8;
        for t in m.cur_types() {
            if t == Type::Typeless {
                continue;
            }
            total += d.type_mod(mtype, t)?;
        }
        Some(total)
    }

    pub fn boost_mult(stat: u32, boost: i8) -> u32 {
        let b = boost.clamp(-6, 6);
        if b >= 0 {
            stat * (2 + b as u32) / 2
        } else {
            stat * 2 / (2 + (-b) as u32)
        }
    }

    /// Speed as Showdown's getStat('spe') computes it (boosts, then modifiers).
    pub fn speed(&self, p: Pos) -> u32 {
        let m = self.m(p);
        let k = ids();
        let mut s = Battle::boost_mult(m.stats[SPE] as u32, m.boosts[B_SPE]);
        let mut md = M1;
        let ab = self.ability(p);
        let w = self.weather();
        if self.sides[p.side as usize].cond.tailwind > 0 {
            md = chain(md, 2 * M1);
        }
        // a fainted Pokémon (its action still queued) is no longer active: its ability and item are ignored
        if m.fainted {
            return apply_mod(s, md).min(10000);
        }
        if ab == k.a_swiftswim && w == Weather::Rain && !self.has_item(p, k.i_utilityumbrella) {
            md = chain(md, 2 * M1);
        }
        if ab == k.a_chlorophyll && w == Weather::Sun && !self.has_item(p, k.i_utilityumbrella) {
            md = chain(md, 2 * M1);
        }
        if ab == k.a_sandrush && w == Weather::Sand {
            md = chain(md, 2 * M1);
        }
        if ab == k.a_slushrush && w == Weather::Snow {
            md = chain(md, 2 * M1);
        }
        if ab == k.a_surgesurfer && self.field.terrain == Terrain::Electric {
            md = chain(md, 2 * M1);
        }
        if ab == k.a_unburden && m.item_lost && m.item == NO_ITEM {
            md = chain(md, 2 * M1);
        }
        if ab == k.a_quickfeet && m.status != Status::None {
            md = chain(md, modv(1.5));
        }
        if ab == k.a_slowstart && m.vol.slow_start > 0 {
            md = chain(md, modv(0.5));
        }
        let it = self.item(p);
        if it == k.i_choicescarf {
            md = chain(md, modv(1.5));
        }
        if it == k.i_ironball {
            md = chain(md, modv(0.5));
        }
        s = apply_mod(s, md);
        // paralysis (priority -101): finalModify the modifiers so far, then floor(spe * 50 / 100)
        if m.status == Status::Par && ab != k.a_quickfeet {
            s = s * 50 / 100;
        }
        s.min(10000)
    }

    /// Speed used to order actions: negated under Trick Room.
    pub fn action_speed(&self, p: Pos) -> i32 {
        let s = self.speed(p) as i32;
        if self.field.trick_room > 0 {
            -s
        } else {
            s
        }
    }

    // ------------------------------------------------------------------ HP

    /// Direct HP loss (Showdown's spreadDamage for one target, with its Damage event handlers).
    /// Returns the HP actually lost.
    pub fn damage(&mut self, cx: &mut Ctx, p: Pos, amount: u32, cause: Cause) -> u32 {
        let k = ids();
        if !self.is_active_alive(p) {
            return 0;
        }
        let mut dmg = amount.max(1);
        let is_move = matches!(cause, Cause::Move(..) | Cause::Confusion);
        let ab = self.ability(p);
        // Magic Guard: only move damage.
        if !is_move && ab == k.a_magicguard && !self.direct_damage_on {
            return 0;
        }
        if is_move {
            let m = self.m(p);
            let full = m.hp == m.maxhp;
            let hp = m.hp as u32;
            if dmg >= hp {
                if m.vol.endure {
                    dmg = hp - 1;
                    cx.add(|| format!("|-activate|{}|move: Endure", self.ident(p)));
                } else if full && hp > 1 {
                    let src_mb = if let Cause::Move(s, mv) = cause { self.ability_ignored(p, Some(s), Some(mv)) } else { false };
                    if ab == k.a_sturdy && !src_mb {
                        dmg = hp - 1;
                        cx.add(|| format!("|-activate|{}|ability: Sturdy", self.ident(p)));
                    } else if self.item(p) == k.i_focussash {
                        dmg = hp - 1;
                        cx.add(|| format!("|-enditem|{}|Focus Sash", self.ident(p)));
                        self.consume_item(cx, p);
                    }
                }
                if dmg >= hp && self.item(p) == k.i_focusband && cx.chance(1, 10) {
                    dmg = hp - 1;
                }
            }
        }
        let src_idx = match cause {
            Cause::Move(s, _) => self.mon(s).map_or(0, |src| src.team_index),
            _ => 0,
        };
        let src_bit = match cause {
            Cause::Move(s, _) => self.mon(s).map_or(0, |src| 1u16 << (s.side as u16 * 6 + src.team_index as u16)),
            _ => 0,
        };
        let m = self.mm(p);
        let lost = dmg.min(m.hp as u32);
        m.hp -= lost as u16;
        if lost > 0 {
            m.hurt_this_turn = true;
            m.hurt_hp = m.hp;
        }
        if lost > 0 {
            m.hurt_by |= src_bit;
        }
        if let Cause::Move(s, mv) = cause {
            if s.side != p.side {
                if let Some(prev) = m.vol.last_foe_hit {
                    if (prev.0.side, prev.3) != (s.side, src_idx) {
                        let o = &mut m.vol.older_foe_hits;
                        let keep = o.iter().copied().flatten().find(|h| (h.0.side, h.2) != (prev.0.side, prev.3) && (h.0.side, h.2) != (s.side, src_idx));
                        *o = [Some((prev.0, prev.1, prev.3)), keep];
                    }
                }
                m.vol.last_foe_hit = Some((s, lost as u16, true, src_idx));
                match dex().mv(mv).category {
                    Category::Physical => m.vol.counter_hit = Some((s, lost as u16)),
                    Category::Special => m.vol.mirror_coat_hit = Some((s, lost as u16)),
                    _ => {}
                }
            }
        }
        if is_move {
            m.last_damage_taken = lost as u16;
        } else {
            // Berserk's onDamage: damage from anything but a move clears the hold
            m.vol.berserk_hold = false;
        }
        if cx.logging() {
            let hp = self.hp_str(p);
            let id = self.ident(p);
            let from = match cause {
                Cause::Move(..) => String::new(),
                Cause::Status => format!("|[from] {}", self.m(p).status.id()),
                Cause::Weather => format!("|[from] {}", self.field.weather.id()),
                Cause::Item => "|[from] item".to_string(),
                Cause::Ability(_) => "|[from] ability".to_string(),
                Cause::Other | Cause::Confusion => String::new(),
            };
            cx.add(|| format!("|-damage|{}|{}{}", id, hp, from));
        }
        if self.m(p).hp == 0 {
            self.faint_queue_push(p);
        }
        lost
    }

    /// A drain's heal (drain moves, Leech Seed, Strength Sap): Big Root's 1.3x, then the source's Liquid Ooze
    /// turns it into damage. Returns the HP healed.
    pub fn drain_heal(&mut self, cx: &mut Ctx, p: Pos, from: Pos, amount: u32) -> u32 {
        let k = ids();
        if !self.is_active_alive(p) || self.m(p).vol.heal_block > 0 {
            return 0;
        }
        let h = if self.item(p) == k.i_bigroot { apply_mod(amount, 5324) } else { amount };
        if self.mon(from).is_some() && self.ability(from) == k.a_liquidooze {
            // Big Root's chainModify is applied only at the end of TryHeal: Liquid Ooze sees the unboosted amount
            self.damage(cx, p, amount, Cause::Ability(from));
            return 0;
        }
        self.heal(cx, p, h)
    }

    pub fn heal(&mut self, cx: &mut Ctx, p: Pos, amount: u32) -> u32 {
        if !self.is_active_alive(p) {
            return 0;
        }
        let m = self.mm(p);
        if m.vol.heal_block > 0 {
            return 0;
        }
        let room = (m.maxhp - m.hp) as u32;
        let h = amount.max(1).min(room);
        m.hp += h as u16;
        if h > 0 && cx.logging() {
            let s = format!("|-heal|{}|{}", self.ident(p), self.hp_str(p));
            cx.add(|| s);
        }
        h
    }

    /// Showdown's pokemon.faint: HP to 0 and a place in the faint queue (resolved after the action).
    /// Showdown's EmergencyExit event (Champions' Emergency Exit / Wimp Out): HP fell to half or less from above.
    pub fn emergency_exit(&mut self, cx: &mut Ctx, p: Pos, original_hp: u32) {
        let k = ids();
        if !self.is_active_alive(p) {
            return;
        }
        let ab = self.ability(p);
        if ab != k.a_emergencyexit && ab != k.a_wimpout {
            return;
        }
        let m = self.m(p);
        let (hp, maxhp) = (m.hp as u32, m.maxhp as u32);
        if 2 * hp > maxhp || 2 * original_hp <= maxhp {
            return;
        }
        if !self.can_switch(p.side as usize) || m.force_switch || m.switch_flag {
            return;
        }
        let m = self.mm(p);
        m.switch_flag = true;
        m.switch_by_move = false;
        cx.add(|| format!("|-activate|{}|ability: {}", self.ident(p), if ab == k.a_wimpout { "Wimp Out" } else { "Emergency Exit" }));
    }

    pub fn faint_queue_push(&mut self, p: Pos) {
        self.faint_counter += 1;
        let c = self.faint_counter;
        if let Some(m) = self.mon_mut(p) {
            m.hp = 0;
            m.switch_flag = false;
            if m.faint_seq == 0 {
                m.faint_seq = c;
            }
        }
    }

    // ------------------------------------------------------------------ items

    /// Uses up the held item (berries, sashes, gems, herbs, balloons...).
    pub fn consume_item(&mut self, _cx: &mut Ctx, p: Pos) {
        let cud = self.ability(p) == ids().a_cudchew;
        let counter = if self.qlen == 0 { 1 } else { 2 };
        let m = self.mm(p);
        m.last_item = m.item;
        if dex().item(m.item).is_berry {
            m.ate_berry = true;
            if cud {
                m.vol.cud_chew = Some((m.item, counter));
            }
        }
        let berry = dex().item(m.item).is_berry;
        m.item = NO_ITEM;
        m.used_item_this_turn = true;
        self.mark_item_lost(p);
        // Ripen's onEatItem: whether the berry the holder just ate was a resist berry (another berry clears it)
        if berry && self.ability(p) == ids().a_ripen {
            let it = self.m(p).last_item;
            self.mm(p).vol.berry_weaken = super::damage::resist_berry(it).is_some();
        }
        // Cheek Pouch's onEatItem (a third of its HP on top of the berry's own effect)
        if berry && self.ability(p) == ids().a_cheekpouch && self.m(p).hp > 0 {
            let h = self.m(p).maxhp as u32 / 3;
            self.heal(_cx, p, h);
        }
        self.symbiosis(_cx, p);
    }

    /// Symbiosis's onAllyAfterUseItem: the holder passes its item to the ally that just used one up.
    pub fn symbiosis(&mut self, cx: &mut Ctx, p: Pos) {
        let k = ids();
        let Some(a) = self.ally_alive(p) else { return };
        if self.ability(a) != k.a_symbiosis || self.m(p).switch_flag || !self.item_removable(a) {
            return;
        }
        if self.m(p).hp == 0 || self.m(p).item != NO_ITEM {
            return;
        }
        let it = self.take_item(a);
        self.mm(p).item = it;
        cx.add(|| format!("|-activate|{}|ability: Symbiosis|{}|[of] {}", self.ident(a), dex().item(it).name, self.ident(p)));
        self.item_gained(cx, p);
    }

    /// eatItem(true): eats the held berry whatever the HP (Stuff Cheeks).
    pub fn eat_item_forced(&mut self, cx: &mut Ctx, p: Pos) {
        let it = self.m(p).item;
        cx.add(|| format!("|-enditem|{}|{}|[eat]", self.ident(p), dex().item(it).name));
        self.consume_item(cx, p);
        self.eat_berry_effect_ex(cx, p, it, false);
    }

    /// Removes the item without "using" it (Knock Off, Trick).
    /// Showdown's directDamage (Struggle's recoil, Curse): no Damage event and no hurtThisTurn (Assurance)
    pub fn direct_damage(&mut self, cx: &mut Ctx, p: Pos, d: u32) {
        let (h, hh) = (self.m(p).hurt_this_turn, self.m(p).hurt_hp);
        self.direct_damage_on = true;
        self.damage(cx, p, d, Cause::Other);
        self.direct_damage_on = false;
        if let Some(m) = self.mon_mut(p) {
            m.hurt_this_turn = h;
            m.hurt_hp = hh;
        }
    }

    pub fn take_item(&mut self, p: Pos) -> ItemId {
        let m = self.mm(p);
        let it = m.item;
        m.item = NO_ITEM;
        if it != NO_ITEM {
            self.mark_item_lost(p);
        }
        it
    }

    /// Unburden's onAfterUseItem/onTakeItem: the 'unburden' volatile is added only while the
    /// holder has Unburden (it ends with the ability)
    pub fn mark_item_lost(&mut self, p: Pos) {
        // a held Metronome whose volatile was dropped (Magic Room) is gone: one held anew starts again (its Start)
        if self.m(p).vol.metro_off == 1 {
            self.mm(p).vol.metro_off = 2;
        }
        if self.ability(p) == ids().a_unburden {
            self.mm(p).item_lost = true;
        }
    }

    /// Whether the item can be removed (Mega Stones of their holder can't).
    pub fn item_removable(&self, p: Pos) -> bool {
        let m = self.m(p);
        if m.item == NO_ITEM {
            return false;
        }
        let it = dex().item(m.item);
        if !it.mega_stone.is_empty() {
            let base = &dex().sp(m.base_species).id;
            let cur = &dex().sp(m.species).base_species;
            if it.mega_stone.iter().any(|(b, _)| b == base || b == cur) {
                return false;
            }
        }
        true
    }

    /// Berry and herb checks after anything changes (Showdown's Update event): Sitrus at half HP, pinch berries,
    /// Lum and status berries, White Herb, Mental Herb.
    pub fn update_items(&mut self, cx: &mut Ctx, p: Pos) {
        let k = ids();
        if !self.is_active_alive(p) {
            return;
        }
        // the fling volatile's onUpdate comes before the item's (a Condition's subOrder): a flung berry is gone
        // before a status from the hit (Spicy Spray) can be cured by it
        if self.m(p).vol.fling {
            self.fling_item_leaves(cx, p);
        }
        let it = self.item(p);
        if it == NO_ITEM {
            return;
        }
        // only berries and Mental Herb react here (White Herb has no onUpdate: see `white_herb`)
        let is_berry = dex().item(it).is_berry;
        if !is_berry && it != k.i_mentalherb {
            return;
        }
        // Unnerve on the other side stops berries.
        if is_berry && self.foes_alive(p).any(|q| self.ability(q) == k.a_unnerve && self.not_started >> (q.side * 2 + q.slot) & 1 == 0) {
            return;
        }
        let m = *self.m(p);
        let gluttony = self.ability(p) == k.a_gluttony;
        let ripen = self.ability(p) == k.a_ripen;
        let mult = if ripen { 2 } else { 1 };
        if m.vol.berserk_hold && (it == k.i_sitrusberry || it == k.i_oranberry || it == k.i_figyberry || it == k.i_aguavberry
            || it == k.i_iapapaberry || it == k.i_magoberry || it == k.i_wikiberry)
        {
            // Berserk's onTryEatItem
        } else if it == k.i_sitrusberry && m.hp as u32 * 2 <= m.maxhp as u32 && m.vol.heal_block == 0 {
            cx.add(|| format!("|-enditem|{}|Sitrus Berry|[eat]", self.ident(p)));
            self.consume_item(cx, p);
            self.heal(cx, p, (m.maxhp as u32 / 4) * mult);
        } else if it == k.i_oranberry && m.hp as u32 * 2 <= m.maxhp as u32 && m.vol.heal_block == 0 {
            self.consume_item(cx, p);
            self.heal(cx, p, 10 * mult);
        } else if [k.i_figyberry, k.i_aguavberry, k.i_iapapaberry, k.i_magoberry, k.i_wikiberry].contains(&it)
            && (m.hp as u32 * 4 <= m.maxhp as u32 || (gluttony && m.hp as u32 * 2 <= m.maxhp as u32))
            && m.vol.heal_block == 0
        {
            self.consume_item(cx, p);
            self.heal(cx, p, (m.maxhp as u32 / 3) * mult);
            // confusion from the disliked flavor is not modelled (natures are mostly neutral to these)
        } else if it == k.i_lumberry && (m.status != Status::None || m.vol.confusion > 0) {
            self.consume_item(cx, p);
            let mm = self.mm(p);
            mm.status = Status::None;
            mm.status_turns = 0;
            mm.vol.confusion = 0;
            cx.add(|| format!("|-curestatus|{}|[from] item: Lum Berry", self.ident(p)));
        } else if (it == k.i_cheriberry && m.status == Status::Par)
            || (it == k.i_chestoberry && m.status == Status::Slp)
            || (it == k.i_pechaberry && matches!(m.status, Status::Psn | Status::Tox))
            || (it == k.i_rawstberry && m.status == Status::Brn)
            || (it == k.i_aspearberry && m.status == Status::Frz)
        {
            self.consume_item(cx, p);
            let mm = self.mm(p);
            mm.status = Status::None;
            mm.status_turns = 0;
        } else if it == k.i_leppaberry && (0..m.nmoves as usize).any(|j| m.pp[j] == 0) {
            cx.add(|| format!("|-enditem|{}|Leppa Berry|[eat]", self.ident(p)));
            self.consume_item(cx, p);
            self.leppa_restore(p, ripen);
        } else if it == k.i_persimberry && m.vol.confusion > 0 {
            self.consume_item(cx, p);
            self.mm(p).vol.confusion = 0;
        } else if it == k.i_mentalherb && (m.vol.attract.is_some() || m.vol.taunt_turns > 0 || m.vol.encore_turns > 0 || m.vol.disable_turns > 0 || m.vol.torment || m.vol.heal_block > 0) {
            self.consume_item(cx, p);
            let mm = self.mm(p);
            mm.vol.attract = None;
            mm.vol.taunt_turns = 0;
            mm.vol.encore_turns = 0;
            mm.vol.disable_turns = 0;
            mm.vol.torment = false;
            mm.vol.heal_block = 0;
        }
    }

    /// Leppa Berry's onEat: 10 PP (20 with Ripen) to the first empty move, else the first not full.
    pub fn leppa_restore(&mut self, p: Pos, ripen: bool) {
        let d = dex();
        let m = self.m(p);
        let maxpp = |j: usize| if m.transformed.is_some() { 5 } else { crate::dex::max_pp(d.mv(m.moves[j])) };
        let n = m.nmoves as usize;
        let slot = (0..n).find(|&j| m.pp[j] == 0).or_else(|| (0..n).find(|&j| m.pp[j] < maxpp(j)));
        if let Some(j) = slot {
            let cap = maxpp(j);
            let mm = self.mm(p);
            mm.pp[j] = (mm.pp[j] + if ripen { 20 } else { 10 }).min(cap);
        }
    }

    /// A berry's Eat effect on `p` (Bug Bite / Pluck: no pinch check; resist berries do nothing).
    pub fn eat_berry_effect(&mut self, cx: &mut Ctx, p: Pos, it: ItemId) {
        self.eat_berry_effect_ex(cx, p, it, true);
    }

    /// `pouch`: run Cheek Pouch here (consume_item already did for the holder's own berry).
    pub fn eat_berry_effect_ex(&mut self, cx: &mut Ctx, p: Pos, it: ItemId, pouch: bool) {
        let k = ids();
        let mult = if self.ability(p) == k.a_ripen { 2 } else { 1 };
        self.mm(p).ate_berry = true;
        // Ripen's onEatItem: a resist berry eaten here weakens the next hit
        if self.ability(p) == k.a_ripen {
            self.mm(p).vol.berry_weaken = super::damage::resist_berry(it).is_some();
        }
        // Cheek Pouch (onEatItem; order against the berry's own heal doesn't change the result)
        if pouch && self.ability(p) == k.a_cheekpouch {
            let h = self.m(p).maxhp as u32 / 3;
            self.heal(cx, p, h);
        }
        // the berry's own Eat is an item event: nothing while the eater ignores items (Magic Room, Klutz)
        // (Cud Chew's second helping; the other eaters check it themselves)
        if self.ignoring_item(p) {
            return;
        }
        let m = *self.m(p);
        let cure = (it == k.i_lumberry && m.status != Status::None)
            || (it == k.i_cheriberry && m.status == Status::Par)
            || (it == k.i_chestoberry && m.status == Status::Slp)
            || (it == k.i_pechaberry && matches!(m.status, Status::Psn | Status::Tox))
            || (it == k.i_rawstberry && m.status == Status::Brn)
            || (it == k.i_aspearberry && m.status == Status::Frz);
        if it == k.i_sitrusberry {
            self.heal(cx, p, (m.maxhp as u32 / 4) * mult);
        } else if [k.i_figyberry, k.i_aguavberry, k.i_iapapaberry, k.i_magoberry, k.i_wikiberry].contains(&it) {
            self.heal(cx, p, (m.maxhp as u32 / 3) * mult);
        } else if it == k.i_oranberry {
            self.heal(cx, p, 10 * mult);
        } else if cure {
            let mm = self.mm(p);
            mm.status = Status::None;
            mm.status_turns = 0;
            cx.add(|| format!("|-curestatus|{}|[msg]", self.ident(p)));
        }
        if (it == k.i_lumberry || it == k.i_persimberry) && self.m(p).vol.confusion > 0 {
            self.mm(p).vol.confusion = 0;
        }
        if it == k.i_leppaberry {
            self.leppa_restore(p, mult == 2);
        }
    }

    /// setItem's Start event for a Pokémon that just got an item (Trick, Recycle, Thief, Symbiosis, Pickpocket,
    /// Magician, Pickup). Start runs even with the item ignored (Magic Room, Klutz): White Herb is used then; the
    /// terrain seeds check ignoringItem themselves.
    pub fn item_gained(&mut self, cx: &mut Ctx, p: Pos) {
        if !self.is_active_alive(p) {
            return;
        }
        if self.m(p).item == ids().i_whiteherb {
            if self.m(p).boosts.iter().any(|&b| b < 0) {
                // useItem's Use event is suppressed with the item ignored: used up, the drops stay
                let used = self.item(p) != NO_ITEM;
                self.consume_item(cx, p);
                for b in self.mm(p).boosts.iter_mut().filter(|_| used) {
                    if *b < 0 {
                        *b = 0;
                    }
                }
                cx.add(|| format!("|-enditem|{}|White Herb", self.ident(p)));
            }
        } else {
            self.terrain_seed(cx, p);
        }
    }

    /// White Herb's check (its onStart, also run on any switch-in, Mega Evolution, move and at residual order 29).
    pub fn white_herb(&mut self, cx: &mut Ctx, p: Pos) {
        if !self.is_active_alive(p) || self.item(p) != ids().i_whiteherb || !self.m(p).boosts.iter().any(|&b| b < 0) {
            return;
        }
        self.consume_item(cx, p);
        let mm = self.mm(p);
        for b in mm.boosts.iter_mut() {
            if *b < 0 {
                *b = 0;
            }
        }
        cx.add(|| format!("|-enditem|{}|White Herb", self.ident(p)));
    }

    /// Mirror Herb's use once it has copied a raise (onAnySwitchIn, onAnyAfterMega, onAnyAfterMove, residual 29).
    /// Mirror Herb's and Opportunist's handlers (the ability first) for one Pokémon.
    pub fn mirror_herb(&mut self, cx: &mut Ctx, p: Pos) {
        if self.is_active_alive(p) && self.m(p).vol.opportunist.iter().any(|&b| b > 0) {
            let b = std::mem::take(&mut self.mm(p).vol.opportunist);
            if self.ability(p) == ids().a_opportunist {
                cx.add(|| format!("|-ability|{}|Opportunist|boost", self.ident(p)));
                self.boost_ex(cx, p, &b, Some(p), BoostEffect::Opportunist, false);
            }
        }
        self.mirror_herb_item(cx, p);
    }

    fn mirror_herb_item(&mut self, cx: &mut Ctx, p: Pos) {
        if !self.is_active_alive(p) || self.item(p) != ids().i_mirrorherb || !self.m(p).vol.mirror_herb.iter().any(|&b| b > 0) {
            return;
        }
        let b = std::mem::take(&mut self.mm(p).vol.mirror_herb);
        cx.add(|| format!("|-enditem|{}|Mirror Herb", self.ident(p)));
        self.consume_item(cx, p);
        self.boost_ex(cx, p, &b, Some(p), BoostEffect::MirrorHerb, false);
    }

    pub fn mirror_herb_all(&mut self, cx: &mut Ctx) {
        let k = ids();
        let mut hs = [(0i32, Pos::new(0, 0)); 4];
        let mut n = 0;
        for p in Battle::all_positions() {
            if self.is_active_alive(p)
                && ((self.item(p) == k.i_mirrorherb && self.m(p).vol.mirror_herb.iter().any(|&b| b > 0))
                    || self.m(p).vol.opportunist.iter().any(|&b| b > 0))
            {
                hs[n] = (self.action_speed(p), p);
                n += 1;
            }
        }
        if n == 0 {
            return;
        }
        let hs = &mut hs[..n];
        super::speed_sort(cx, hs, |a, b| b.0.cmp(&a.0));
        for &(_, p) in hs.iter() {
            self.mirror_herb(cx, p);
        }
    }

    /// White Herb's onAny* handlers: every holder on the field, fastest first.
    pub fn white_herb_all(&mut self, cx: &mut Ctx) {
        let k = ids();
        let mut hs = [(0i32, Pos::new(0, 0)); 4];
        let mut n = 0;
        for p in Battle::all_positions() {
            if self.is_active_alive(p) && self.item(p) == k.i_whiteherb {
                hs[n] = (self.action_speed(p), p);
                n += 1;
            }
        }
        if n == 0 {
            return;
        }
        let hs = &mut hs[..n];
        super::speed_sort(cx, hs, |a, b| b.0.cmp(&a.0));
        for &mut (_, p) in hs {
            self.white_herb(cx, p);
        }
    }

    pub fn update_all(&mut self, cx: &mut Ctx) {
        for p in Battle::all_positions() {
            if self.mon(p).map_or(false, |m| m.vol.fling) {
                self.fling_item_leaves(cx, p);
            }
            if self.mon(p).map_or(false, |m| m.vol.disguise_busted) {
                self.disguise_bust(cx, p);
            }
            // Syrup Bomb's onUpdate: it ends once its source isn't active
            if let Some((s, i)) = self.mon(p).filter(|m| m.vol.syrup_bomb > 0).and_then(|m| m.vol.syrup_source) {
                let src = &self.sides[s as usize].mons[i as usize];
                // (isActive: a source at 0 HP whose faint isn't processed yet still counts, as during the
                // Weather's Update in the end of turn)
                if !src.active || src.fainted {
                    let mm = self.mm(p);
                    mm.vol.syrup_bomb = 0;
                    mm.vol.syrup_source = None;
                }
            }
            self.trace_update(cx, p);
            self.ability_cure_update(cx, p);
            self.commander_update(cx, p);
            self.update_items(cx, p);
        }
        // Forecast's WeatherChange also runs when Cloud Nine or Air Lock starts or ends (a Mega Evolution, a
        // switch, Gastro Acid...): a Castform whose switch-in effects have run follows the weather it feels (one
        // just switched in waits for its own start, after the hazards)
        for p in Battle::all_positions() {
            if self.mon(p).map_or(false, |m| m.started) {
                self.forecast(cx, p);
            }
        }
    }

    /// The status-immunity abilities' onUpdate: a Pokémon that has the status anyway (it came with the ability from
    /// Skill Swap, Trace, Receiver...) is cured.
    pub fn ability_cure_update(&mut self, cx: &mut Ctx, p: Pos) {
        if !self.is_active_alive(p) {
            return;
        }
        let k = ids();
        let ab = self.ability(p);
        if ab == NO_ABILITY {
            return;
        }
        let st = self.m(p).status;
        let cures = match st {
            Status::Slp => ab == k.a_insomnia || ab == k.a_vitalspirit,
            Status::Par => ab == k.a_limber,
            Status::Brn => ab == k.a_waterveil || ab == k.a_waterbubble || ab == k.a_thermalexchange,
            Status::Psn | Status::Tox => ab == k.a_immunity || ab == k.a_pastelveil,
            Status::Frz => ab == k.a_magmaarmor,
            Status::None => false,
        };
        if cures {
            cx.add(|| format!("|-activate|{}|ability: {}", self.ident(p), dex().ability(ab).name));
            self.cure_status(cx, p);
        }
        if ab == k.a_owntempo && self.m(p).vol.confusion > 0 {
            cx.add(|| format!("|-activate|{}|ability: Own Tempo", self.ident(p)));
            self.mm(p).vol.confusion = 0;
            cx.add(|| format!("|-end|{}|confusion", self.ident(p)));
        }
        if ab == k.a_oblivious {
            if self.m(p).vol.attract.is_some() {
                cx.add(|| format!("|-activate|{}|ability: Oblivious", self.ident(p)));
                self.mm(p).vol.attract = None;
                cx.add(|| format!("|-end|{}|move: Attract|[from] ability: Oblivious", self.ident(p)));
            }
            if self.m(p).vol.taunt_turns > 0 {
                self.mm(p).vol.taunt_turns = 0;
            }
        }
    }

    /// Commander's Update (also its onStart and onAnySwitchIn): a Tatsugiri beside a Dondozo jumps into its mouth.
    /// The Tatsugiri's queued actions are cancelled and it stays in until the Dondozo is gone; the Dondozo gets +2
    /// in every stat but HP and accuracy/evasion and can't leave.
    pub fn commander_update(&mut self, cx: &mut Ctx, p: Pos) {
        let k = ids();
        if !self.is_active_alive(p) || self.ability(p) != k.a_commander || self.run_switch_next {
            return;
        }
        let ally = self.ally_alive(p);
        if self.m(p).switch_flag || ally.map_or(false, |a| self.m(a).switch_flag) {
            return;
        }
        let d = dex();
        let ok = d.sp(self.m(p).species).base_species == "tatsugiri"
            && ally.map_or(false, |a| d.sp(self.m(a).species).base_species == "dondozo");
        let Some(a) = ally.filter(|_| ok) else {
            if self.m(p).vol.commanding {
                self.mm(p).vol.commanding = false;
            }
            return;
        };
        if self.m(p).vol.commanding || self.m(a).vol.commanded.is_some() {
            return;
        }
        self.cancel_action(p);
        cx.add(|| format!("|-activate|{}|ability: Commander|[of] {}", self.ident(p), self.ident(a)));
        let ti = self.m(p).team_index;
        self.mm(p).vol.commanding = true;
        self.mm(a).vol.commanded = Some(ti);
        self.boost_ex(cx, a, &[2, 2, 2, 2, 2, 0, 0], Some(p), BoostEffect::Other, false);
    }

    /// Fling's volatile onUpdate: the thrown item is gone (it counts as used: Unburden).
    fn fling_item_leaves(&mut self, cx: &mut Ctx, p: Pos) {
        let m = self.mm(p);
        m.vol.fling = false;
        let it = m.item;
        if it == NO_ITEM {
            return;
        }
        m.item = NO_ITEM;
        m.last_item = it;
        m.used_item_this_turn = true;
        self.mark_item_lost(p);
        cx.add(|| format!("|-enditem|{}|{}|[from] move: Fling", self.ident(p), dex().item(it).name));
        self.symbiosis(cx, p);
    }

    /// Showdown's queue.cancelAction: every queued action of the Pokémon at `p` goes.
    pub fn cancel_action(&mut self, p: Pos) {
        let me = self.m(p).team_index;
        self.cancel_actions_of(p.side, me);
    }

    /// cancelAction by identity: side and team index.
    pub fn cancel_actions_of(&mut self, side: u8, me: u8) {
        let p = Pos::new(side as usize, 0);
        let n = self.qlen as usize;
        let mut w = 0;
        for i in 0..n {
            let a = self.queue[i];
            if a.kind != ActionKind::Residual && a.side == p.side && a.mon == me {
                continue;
            }
            self.queue[w] = a;
            w += 1;
        }
        self.qlen = w as u8;
    }

    /// Disguise's Update: Mimikyu-Busted (permanent) and an eighth of its HP.
    fn disguise_bust(&mut self, cx: &mut Ctx, p: Pos) {
        let k = ids();
        self.mm(p).vol.disguise_busted = false;
        if !self.is_active_alive(p) || self.m(p).species != k.s_mimikyu {
            return;
        }
        let i = self.sides[p.side as usize].active[p.slot as usize] as usize;
        self.set_species(p.side as usize, i, k.s_mimikyubusted);
        cx.add(|| format!("|detailschange|{}|Mimikyu-Busted", self.ident(p)));
        let d = (self.m(p).maxhp as u32 / 8).max(1);
        self.damage(cx, p, d, Cause::Other);
    }

    // ------------------------------------------------------------------ boosts

    /// Applies stat changes to `p`. `src` = who caused it (for Mirror Armor, Defiant, Competitive, Clear Body).
    /// Returns whether any stat changed.
    pub fn boost(&mut self, cx: &mut Ctx, p: Pos, boosts: &Boosts, src: Option<Pos>, from_move: Option<MoveId>, secondary: bool) -> bool {
        let eff = match from_move {
            Some(m) => BoostEffect::Move(m),
            None => BoostEffect::Other,
        };
        self.boost_ex(cx, p, boosts, src, eff, secondary)
    }

    /// Showdown's battle.boost: ChangeBoost (Contrary, Simple), capping, TryBoost (Clear Body and friends, Mirror
    /// Armor, Mist), then each stat with its AfterEachBoost (Defiant, Competitive), then AfterBoost (Rattled,
    /// Adrenaline Orb).
    pub fn boost_ex(&mut self, cx: &mut Ctx, p: Pos, boosts: &Boosts, src: Option<Pos>, eff: BoostEffect, secondary: bool) -> bool {
        let k = ids();
        if !self.is_active_alive(p) {
            return false;
        }
        // gen 6+: no boosts once the foe side has nothing left (pokemonLeft drops as a faint is resolved)
        let fs = &self.sides[p.foe_side()];
        if !fs.mons[..fs.n as usize].iter().any(|m| !m.fainted) {
            return false;
        }
        let mut b = *boosts;
        let own = src.map_or(false, |s| s == p);
        let from_move = if let BoostEffect::Move(m) = eff { Some(m) } else { None };
        let ab = if let (Some(s), Some(mv)) = (src, from_move) {
            self.target_ability(p, s, mv)
        } else if self.move_breaker.map_or(false, |b| b != p && self.is_active_alive(b)) && dex().ability(self.ability(p)).breakable {
            // suppressingAbility: a breakable ability is off while a Mold Breaker move runs (Intimidate from Role Play)
            NO_ABILITY
        } else {
            self.ability(p)
        };
        // ChangeBoost: Contrary / Simple
        if ab == k.a_contrary {
            for x in b.iter_mut() {
                *x = -*x;
            }
        } else if ab == k.a_simple {
            for x in b.iter_mut() {
                *x *= 2;
            }
        }
        // getCappedBoost: entries stay (possibly at 0) so handlers can see them
        let mut present = [false; 7];
        {
            let m = self.m(p);
            for i in 0..7 {
                if b[i] != 0 {
                    present[i] = true;
                    b[i] = ((m.boosts[i] as i32 + b[i] as i32).clamp(-6, 6) - m.boosts[i] as i32) as i8;
                }
            }
        }
        // TryBoost
        if !own {
            let item_blocks = self.item(p) == k.i_clearamulet;
            let blocks_all = ab == k.a_clearbody || ab == k.a_whitesmoke || ab == k.a_fullmetalbody || item_blocks;
            let mist = self.sides[p.side as usize].cond.mist > 0
                && src.map_or(true, |s| s.side == p.side || self.ability(s) != k.a_infiltrator)
                && src.is_some();
            if blocks_all || mist {
                let mut any = false;
                for i in 0..7 {
                    if present[i] && b[i] < 0 {
                        present[i] = false;
                        b[i] = 0;
                        any = true;
                    }
                }
                if any && !secondary {
                    cx.add(|| format!("|-fail|{}|unboost", self.ident(p)));
                }
            }
            // Flower Veil (the holder's or its ally's): Grass types' drops
            if self.m(p).has_type(Type::Grass) {
                let fv_at = |b: &Battle, q: Pos| {
                    b.is_active_alive(q)
                        && (if q == p { ab } else { b.ability(q) }) == k.a_flowerveil
                        && !(q != p && from_move.is_some() && b.ability_ignored(q, src, from_move))
                };
                let holder = if fv_at(self, p) {
                    Some(p)
                } else {
                    self.ally_alive(p).filter(|&q| fv_at(self, q))
                };
                if let Some(h) = holder {
                    let mut any = false;
                    for i in 0..7 {
                        if present[i] && b[i] < 0 {
                            present[i] = false;
                            b[i] = 0;
                            any = true;
                        }
                    }
                    if any && !secondary {
                        cx.add(|| format!("|-block|{}|ability: Flower Veil|[of] {}", self.ident(p), self.ident(h)));
                    }
                }
            }
            let single = if ab == k.a_hypercutter {
                Some(B_ATK)
            } else if ab == k.a_keeneye || ab == k.a_mindseye || ab == k.a_illuminate {
                Some(B_ACC)
            } else if ab == k.a_bigpecks {
                Some(B_DEF)
            } else {
                None
            };
            if let Some(i) = single {
                if present[i] && b[i] < 0 {
                    present[i] = false;
                    b[i] = 0;
                }
            }
            if ab == k.a_mirrorarmor && src.is_some() && eff != BoostEffect::MirrorArmor {
                let s = src.unwrap();
                for i in 0..7 {
                    if present[i] && b[i] < 0 {
                        if self.m(p).boosts[i] == -6 {
                            continue;
                        }
                        let mut neg = [0i8; 7];
                        neg[i] = b[i];
                        present[i] = false;
                        b[i] = 0;
                        if self.mon(s).map_or(false, |m| m.hp > 0) {
                            cx.add(|| format!("|-ability|{}|Mirror Armor", self.ident(p)));
                            self.boost_ex(cx, s, &neg, Some(p), BoostEffect::MirrorArmor, true);
                        }
                    }
                }
            }
        }
        if eff == BoostEffect::Intimidate && present[B_ATK] {
            if ab == k.a_innerfocus || ab == k.a_oblivious || ab == k.a_owntempo || ab == k.a_scrappy {
                present[B_ATK] = false;
                b[B_ATK] = 0;
                cx.add(|| format!("|-fail|{}|unboost|[from] ability", self.ident(p)));
            } else if ab == k.a_guarddog {
                present[B_ATK] = false;
                b[B_ATK] = 0;
                self.boost_ex(cx, p, &[1, 0, 0, 0, 0, 0, 0], Some(p), BoostEffect::Other, false);
            }
        }
        if !self.is_active_alive(p) {
            return false;
        }
        let mut success = false;
        for i in 0..7 {
            if !present[i] {
                continue;
            }
            let delta = {
                let m = self.mm(p);
                let old = m.boosts[i];
                let new = (old as i32 + b[i] as i32).clamp(-6, 6) as i8;
                m.boosts[i] = new;
                new - old
            };
            if cx.logging() {
                let name = BOOST_NAMES[i];
                let id = format!("p{}{}", p.side + 1, if p.slot == 0 { 'a' } else { 'b' });
                let line = if b[i] > 0 { format!("|-boost|{}|{}|{}", id, name, delta) } else { format!("|-unboost|{}|{}|{}", id, name, -delta) };
                cx.add(|| line);
            }
            if delta != 0 {
                success = true;
                // AfterEachBoost: Defiant / Competitive, for a drop caused by a foe
                if b[i] < 0 && src.map_or(false, |s| s.side != p.side) && self.is_active_alive(p) {
                    let a = self.ability(p);
                    if a == k.a_defiant {
                        self.boost_ex(cx, p, &[2, 0, 0, 0, 0, 0, 0], Some(p), BoostEffect::Other, false);
                    } else if a == k.a_competitive {
                        self.boost_ex(cx, p, &[0, 0, 2, 0, 0, 0, 0], Some(p), BoostEffect::Other, false);
                    }
                }
            }
        }
        // AfterBoost
        if eff == BoostEffect::Intimidate && self.is_active_alive(p) {
            if present[B_ATK] && b[B_ATK] != 0 && self.ability(p) == k.a_rattled {
                self.boost_ex(cx, p, &[0, 0, 0, 0, 1, 0, 0], Some(p), BoostEffect::Other, false);
            }
            if self.item(p) == k.i_adrenalineorb && self.m(p).boosts[B_SPE] < 6 && !(present[B_ATK] && b[B_ATK] == 0) {
                self.consume_item(cx, p);
                self.boost_ex(cx, p, &[0, 0, 0, 0, 1, 0, 0], Some(p), BoostEffect::Item, false);
            }
        }
        // Mirror Herb's onFoeAfterBoost: a foe's holder notes the raises
        // (and Opportunist's)
        if eff != BoostEffect::MirrorHerb && eff != BoostEffect::Opportunist && (0..7).any(|i| present[i] && b[i] > 0) {
            for q in [Pos::new(p.foe_side(), 0), Pos::new(p.foe_side(), 1)] {
                if !self.is_active_alive(q) {
                    continue;
                }
                let (herb, opp) = (self.item(q) == k.i_mirrorherb, self.ability(q) == k.a_opportunist);
                let mm = self.mm(q);
                for i in 0..7 {
                    if present[i] && b[i] > 0 {
                        if herb {
                            mm.vol.mirror_herb[i] += b[i];
                        }
                        if opp {
                            mm.vol.opportunist[i] += b[i];
                        }
                    }
                }
            }
        }
        if success {
            let m = self.mm(p);
            if (0..7).any(|i| present[i] && b[i] > 0) {
                m.stats_raised_this_turn = true;
            }
            if (0..7).any(|i| present[i] && b[i] < 0) {
                m.stats_lowered_this_turn = true;
            }
        }
        success
    }

    // ------------------------------------------------------------------ status

    /// trySetStatus. `src` is the Pokémon applying it (None for Toxic Orb / Flame Orb / terrain etc.).
    pub fn try_set_status(&mut self, cx: &mut Ctx, p: Pos, st: Status, src: Option<Pos>, mv: Option<MoveId>) -> bool {
        let k = ids();
        if !self.is_active_alive(p) {
            return false;
        }
        let m = *self.m(p);
        if m.status != Status::None {
            return false;
        }
        // Uproar's onAnySetStatus
        if st == Status::Slp && Battle::all_positions().iter().any(|&q| self.is_active_alive(q) && self.m(q).vol.uproar > 0) {
            return false;
        }
        // type immunities
        match st {
            Status::Brn if m.has_type(Type::Fire) => return false,
            Status::Par if m.has_type(Type::Electric) => return false,
            Status::Frz if m.has_type(Type::Ice) => return false,
            Status::Psn | Status::Tox => {
                let corrosion = src.map_or(false, |s| self.ability(s) == k.a_corrosion);
                if (m.has_type(Type::Poison) || m.has_type(Type::Steel)) && !corrosion {
                    return false;
                }
            }
            _ => {}
        }
        if st == Status::Frz && self.weather_for(p) == Weather::Sun {
            return false;
        }
        let ab = match (src, mv) {
            (Some(s), Some(mvid)) => self.target_ability(p, s, mvid),
            _ => self.ability(p),
        };
        // the ally's veil: a Mold Breaker move's user ignores it too (suppressingAbility: anyone but the user)
        let aa = match self.ally_alive(p) {
            Some(q) if mv.is_some() && self.ability_ignored(q, src, mv) => NO_ABILITY,
            Some(q) => self.ability(q),
            None => NO_ABILITY,
        };
        let blocked = match st {
            Status::Slp => ab == k.a_insomnia || ab == k.a_vitalspirit || ab == k.a_sweetveil || aa == k.a_sweetveil,
            Status::Par => ab == k.a_limber,
            Status::Brn => ab == k.a_waterveil || ab == k.a_waterbubble || ab == k.a_thermalexchange,
            Status::Psn | Status::Tox => ab == k.a_immunity || ab == k.a_pastelveil || aa == k.a_pastelveil,
            Status::Frz => ab == k.a_magmaarmor,
            Status::None => false,
        } || ab == k.a_purifyingsalt
            || (ab == k.a_leafguard && self.weather_for(p) == Weather::Sun)
            // Flower Veil: only against a status from another Pokémon (not Rest, not Yawn's sleep)
            || (matches!(src, Some(q) if q != p) && mv != Some(k.m_yawn) && m.has_type(Type::Grass)
                && (ab == k.a_flowerveil || aa == k.a_flowerveil));
        if blocked {
            return false;
        }
        if st == Status::Slp && self.sleep_clause && !self.own_doing(p, src) {
            let own = &self.sides[p.side as usize];
            if own.mons[..own.n as usize].iter().any(|m| m.alive() && m.status == Status::Slp && !m.own_sleep) {
                return false;
            }
        }
        // terrains (grounded targets, not semi-invulnerable ones; a Mold Breaker move's target loses Levitate)
        let grounded = match (src, mv) {
            (Some(s), Some(m)) => self.is_grounded_vs(p, s, m),
            _ => self.is_grounded(p),
        };
        if grounded && !self.semi_inv(p) {
            if self.field.terrain == Terrain::Misty {
                return false;
            }
            if self.field.terrain == Terrain::Electric && st == Status::Slp {
                return false;
            }
        }
        // Safeguard against anyone else's moves and abilities (an ally's too; a foe's Infiltrator gets through, but
        // only with a move: effect.infiltrates, so not Toxic Spikes or an ability)
        if let Some(s) = src {
            if s != p && self.sides[p.side as usize].cond.safeguard > 0 && !(mv.is_some() && s.side != p.side && self.ability(s) == k.a_infiltrator) {
                return false;
            }
        }
        if st == Status::Slp && m.vol.substitute > 0 && src.map_or(false, |s| s != p) {
            // handled by the substitute check in move execution
        }
        self.set_status(cx, p, st, src);
        true
    }

    pub fn ally_has(&self, p: Pos, a: AbilityId) -> bool {
        self.ally_alive(p).map_or(false, |q| self.ability(q) == a)
    }

    /// Sets the status unconditionally (Champions durations), then the reactions to it.
    /// Is this sleep the side's own doing (Rest, or a Yawn from the partner)?
    fn own_doing(&self, p: Pos, src: Option<Pos>) -> bool {
        src.map_or(self.m(p).vol.yawn_own, |s| s.side == p.side)
    }

    pub fn set_status(&mut self, cx: &mut Ctx, p: Pos, st: Status, src: Option<Pos>) {
        let k = ids();
        let own = self.own_doing(p, src);
        let turns = match st {
            // Champions: sleep lasts 2-3 turns: sample([2, 3, 3])
            Status::Slp => [2u8, 3, 3][cx.random(3) as usize],
            Status::Frz => 3,
            _ => 0,
        };
        {
            let m = self.mm(p);
            m.status = st;
            m.status_turns = turns;
            m.own_sleep = own;
        }
        cx.add(|| format!("|-status|{}|{}", self.ident(p), st.id()));
        // Synchronize (Showdown: any other source, the same status, never from Toxic Spikes)
        if let Some(s) = src {
            if s != p
                && !std::mem::take(&mut self.status_from_hazard)
                && self.ability(p) == k.a_synchronize
                && matches!(st, Status::Brn | Status::Par | Status::Psn | Status::Tox)
            {
                cx.add(|| format!("|-activate|{}|ability: Synchronize", self.ident(p)));
                self.try_set_status(cx, s, st, Some(p), None);
            }
        }
        // (a status from DamagingHit, Flame Body's, waits for the hit's Update: Thief's AfterHit sees the berry;
        // Lum Berry alone has onAfterSetStatus and is eaten at once)
        if !self.defer_item_update || self.item(p) == k.i_lumberry {
            self.update_items(cx, p);
        }
    }

    pub fn cure_status(&mut self, cx: &mut Ctx, p: Pos) {
        let m = self.mm(p);
        m.status = Status::None;
        m.status_turns = 0;
        cx.add(|| format!("|-curestatus|{}", self.ident(p)));
    }

    /// Confusion as a volatile (2-5 turns in Gen 9 Showdown: random(2, 6)).
    pub fn try_confuse(&mut self, cx: &mut Ctx, p: Pos, src: Option<Pos>, mv: Option<MoveId>) -> bool {
        let k = ids();
        if !self.is_active_alive(p) || self.m(p).vol.confusion > 0 {
            return false;
        }
        let ab = match (src, mv) {
            (Some(s), Some(mvid)) => self.target_ability(p, s, mvid),
            _ => self.ability(p),
        };
        if ab == k.a_owntempo {
            return false;
        }
        let grounded = match (src, mv) {
            (Some(s), Some(m)) => self.is_grounded_vs(p, s, m),
            _ => self.is_grounded(p),
        };
        if grounded && !self.semi_inv(p) && self.field.terrain == Terrain::Misty {
            return false;
        }
        if let Some(s) = src {
            if s != p && self.sides[p.side as usize].cond.safeguard > 0 && !(mv.is_some() && s.side != p.side && self.ability(s) == k.a_infiltrator) {
                return false;
            }
        }
        // Axe Kick's confusion lasts at least 3 turns
        let min = if mv == Some(k.m_axekick) { 3 } else { 2 };
        let t = cx.rng.range(min, 6) as u8;
        self.mm(p).vol.confusion = t;
        cx.add(|| format!("|-start|{}|confusion", self.ident(p)));
        if !self.defer_item_update && (self.item(p) == k.i_persimberry || self.item(p) == k.i_lumberry) {
            self.update_items(cx, p);
        }
        true
    }

    // ------------------------------------------------------------------ logging helpers

    pub fn ident(&self, p: Pos) -> String {
        let name = self.mon(p).map(|m| m.name()).unwrap_or("?");
        format!("p{}{}: {}", p.side + 1, if p.slot == 0 { 'a' } else { 'b' }, name)
    }
    pub fn hp_str(&self, p: Pos) -> String {
        match self.mon(p) {
            Some(m) if m.hp == 0 => "0 fnt".to_string(),
            Some(m) => {
                let st = if m.status != Status::None { format!(" {}", m.status.id()) } else { String::new() };
                format!("{}/{}{}", m.hp, m.maxhp, st)
            }
            None => "?".into(),
        }
    }
}

