//! Move execution: Showdown's runMove, useMove, trySpreadMoveHit and its hit steps, spreadMoveHit, effects.

use super::damage::ActiveMove;
use super::effects::Cause;
use super::{apply_mod, chain, modv, Ctx, M1};
use crate::dex::*;
use crate::ids::ids;
use crate::state::*;

/// Moves that charge for a turn before hitting (semi-invulnerable ones marked).
pub(super) fn two_turn(id: MoveId) -> Option<bool> {
    let k = ids();
    if id == k.m_fly || id == k.m_bounce || id == k.m_dig || id == k.m_dive || id == k.m_phantomforce || id == k.m_shadowforce {
        Some(true)
    } else if id == k.m_solarbeam || id == k.m_solarblade || id == k.m_electroshot || id == k.m_meteorbeam || id == k.m_skullbash
        || id == k.m_skyattack || id == k.m_freezeshock || id == k.m_iceburn || id == k.m_geomancy || id == k.m_razorwind
    {
        Some(false)
    } else {
        None
    }
}

impl Battle {
    /// Whether any Pokémon still has a move or switch queued this turn (Showdown's queue.willAct).
    fn will_act(&self) -> bool {
        self.queue[..self.qlen as usize].iter().any(|a| matches!(a.kind, ActionKind::Move | ActionKind::Switch | ActionKind::Mega))
    }

    /// The queued move action of the Pokémon at `p`, if it hasn't moved yet.
    pub(super) fn queued_move(&self, p: Pos) -> Option<&Action> {
        let me = self.mon(p)?.team_index;
        self.queue[..self.qlen as usize]
            .iter()
            .find(|a| a.kind == ActionKind::Move && a.side == p.side && a.slot == p.slot && a.mon == me)
    }

    // ------------------------------------------------------------------ runMove

    pub fn run_move(&mut self, cx: &mut Ctx, p: Pos, ms: u8, target_loc: i8, priority: i8) {
        let k = ids();
        let d = dex();
        self.pending_lock = None;
        {
            let m = self.mm(p);
            m.move_actions = m.move_actions.saturating_add(1);
            // the action Round moved up (its sourceEffect)
            let rp = std::mem::take(&mut m.vol.round_pending);
            m.vol.round_boost = rp > 0;
            m.vol.round_ignore = rp > 1;
        }
        let mut m = *self.m(p);
        // locked / charging moves take over
        let mut target_loc = target_loc;
        let mut mid = if ms == 4 { k.m_struggle } else { m.moves[ms as usize] };
        let mut locked = false;
        if let Some((lm, _, loc)) = m.vol.locked_move {
            mid = lm;
            target_loc = loc;
            locked = true;
        }
        // Uproar's onLockMove: the uproar goes on whatever move was chosen
        // (an Uproar called by Copycat locks too, though the move isn't in the moveset)
        if m.vol.uproar > 0 {
            mid = k.m_uproar;
            locked = true;
        }
        let charging_now = m.vol.charging;
        if let Some((cm, loc)) = charging_now {
            mid = cm;
            target_loc = loc;
            locked = true;
        }
        let mv = d.mv(mid);

        // Destiny Bond ends when its user tries any other move (onBeforeMove / onMoveAborted); a repeated Destiny
        // Bond removes it in onPrepareHit and fails
        self.destiny_bond_repeat = false;
        if m.vol.destiny_bond {
            self.mm(p).vol.destiny_bond = false;
            self.destiny_bond_repeat = mid == k.m_destinybond;
        }

        // ---- BeforeMove (Glaive Rush's drawback ends first, priority 100)
        if m.vol.glaive_rush > 0 {
            self.mm(p).vol.glaive_rush = 0;
        }
        if m.vol.recharge {
            self.mm(p).vol.recharge = false;
            cx.add(|| format!("|cant|{}|recharge", self.ident(p)));
            // mustrecharge's onBeforeMove returns null: moveThisTurnResult stays null (Stomping Tantrum doesn't double)
            return;
        }
        if m.status == Status::Slp {
            let dec = if self.ability(p) == k.a_earlybird { 2 } else { 1 };
            let t = m.status_turns.saturating_sub(dec);
            self.mm(p).status_turns = t;
            if t == 0 {
                self.cure_status(cx, p);
            } else {
                cx.add(|| format!("|cant|{}|slp", self.ident(p)));
                if !mv.sleep_usable {
                    self.mm(p).move_this_turn_failed = true;
                    self.clear_lock_on_fail(p, mid);
                    return;
                }
            }
        }
        if m.status == Status::Frz {
            // a defrost move passes frz's onBeforeMove; it thaws the user in onModifyMove, below
            if !mv.has(flags::DEFROST) {
                let t = m.status_turns.saturating_sub(1);
                self.mm(p).status_turns = t;
                if t == 0 || cx.chance(1, 4) {
                    self.cure_status(cx, p);
                } else {
                    cx.add(|| format!("|cant|{}|frz", self.ident(p)));
                    self.mm(p).move_this_turn_failed = true;
                    self.clear_lock_on_fail(p, mid);
                    return;
                }
            }
        }
        m = *self.m(p);
        if m.vol.flinch {
            cx.add(|| format!("|cant|{}|flinch", self.ident(p)));
            if self.ability(p) == k.a_steadfast {
                self.boost(cx, p, &[0, 0, 0, 0, 1, 0, 0], Some(p), None, false);
            }
            self.mm(p).move_this_turn_failed = true;
            self.clear_lock_on_fail(p, mid);
            return;
        }
        if m.vol.disable_turns > 0 && m.vol.disable_move == mid {
            // Disable stops the move even mid-charge (MoveAborted ends the charge; a rampage lock stays)
            cx.add(|| format!("|cant|{}|Disable", self.ident(p)));
            self.mm(p).move_this_turn_failed = true;
            self.clear_lock_on_fail(p, mid);
            return;
        }
        // (each of these BeforeMove failures aborts the move: MoveAborted ends a charge)
        if m.vol.throat_chop > 0 && mv.has(flags::SOUND) {
            self.mm(p).move_this_turn_failed = true;
            self.clear_lock_on_fail(p, mid);
            return;
        }
        if m.vol.heal_block > 0 && mv.has(flags::HEAL) {
            self.mm(p).move_this_turn_failed = true;
            self.clear_lock_on_fail(p, mid);
            return;
        }
        if m.vol.taunt_turns > 0 && mv.is_status() && mid != k.m_struggle {
            cx.add(|| format!("|cant|{}|move: Taunt", self.ident(p)));
            self.mm(p).move_this_turn_failed = true;
            self.clear_lock_on_fail(p, mid);
            return;
        }
        // Imprison: onFoeBeforeMove of an active foe that knows the move
        if mid != k.m_struggle
            && self.foes_alive(p).any(|q| self.m(q).vol.imprison && self.m(q).moves.iter().any(|&x| x == mid))
        {
            cx.add(|| format!("|cant|{}|move: Imprison", self.ident(p)));
            self.mm(p).move_this_turn_failed = true;
            self.clear_lock_on_fail(p, mid);
            return;
        }
        if self.field.gravity > 0 && mv.has(flags::GRAVITY) {
            self.mm(p).move_this_turn_failed = true;
            self.clear_lock_on_fail(p, mid);
            return;
        }
        if m.vol.confusion > 0 {
            let c = m.vol.confusion - 1;
            self.mm(p).vol.confusion = c;
            if c == 0 {
                cx.add(|| format!("|-end|{}|confusion", self.ident(p)));
            } else if cx.chance(1, 3) {
                let dmg = self.confusion_damage(cx, p);
                cx.add(|| format!("|-activate|{}|confusion", self.ident(p)));
                // the self-hit is a move's damage: Disguise takes it
                let mm = self.m(p);
                if mm.species == k.s_mimikyu && !mm.vol.disguise_busted && self.ability(p) == k.a_disguise {
                    cx.add(|| format!("|-activate|{}|ability: Disguise", self.ident(p)));
                    self.mm(p).vol.disguise_busted = true;
                } else {
                    self.damage(cx, p, dmg, Cause::Confusion);
                }
                self.mm(p).move_this_turn_failed = true;
                self.clear_lock_on_fail(p, mid);
                return;
            }
        }
        // Attract (BeforeMove priority 2, between confusion and paralysis); it ends once its source has left
        if let Some((ss, sti)) = self.m(p).vol.attract {
            if !self.sides[ss as usize].active.contains(&sti) || self.sides[ss as usize].mons[sti as usize].fainted {
                self.mm(p).vol.attract = None;
            } else {
                cx.add(|| format!("|-activate|{}|move: Attract", self.ident(p)));
                if cx.chance(1, 2) {
                    cx.add(|| format!("|cant|{}|Attract", self.ident(p)));
                    self.mm(p).move_this_turn_failed = true;
                    self.clear_lock_on_fail(p, mid);
                    return;
                }
            }
        }
        if self.m(p).status == Status::Par && cx.chance(1, 8) {
            cx.add(|| format!("|cant|{}|par", self.ident(p)));
            self.mm(p).move_this_turn_failed = true;
            self.clear_lock_on_fail(p, mid);
            return;
        }

        // choicelock's onBeforeMove: a move other than the locked one (a charge or rampage another move called)
        // fails without using PP
        if let Some(lock) = self.m(p).vol.choice_lock {
            if !d.item(self.m(p).item).is_choice || self.m(p).move_slot(lock).is_none() {
                self.mm(p).vol.choice_lock = None;
            } else if d.item(self.item(p)).is_choice && mid != lock && mid != k.m_struggle {
                cx.add(|| format!("|move|{}|{}", self.ident(p), mv.name));
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                self.mm(p).move_this_turn_failed = true;
                self.clear_lock_on_fail(p, mid);
                return;
            }
        }
        // Focus Punch's beforeMoveCallback: it lost its focus
        if mid == k.m_focuspunch && self.m(p).vol.focus_lost {
            cx.add(|| format!("|cant|{}|Focus Punch|Focus Punch", self.ident(p)));
            self.mm(p).move_this_turn_failed = true;
            self.clear_lock_on_fail(p, mid);
            return;
        }
        // ---- PP, last move, choice lock
        if !locked && ms < 4 && self.m(p).pp[ms as usize] == 0 {
            // Pressure or Spite emptied the move after it was chosen
            cx.add(|| format!("|cant|{}|nopp", self.ident(p)));
            self.mm(p).move_this_turn_failed = true;
            return;
        }
        if !locked && ms < 4 {
            let mm = self.mm(p);
            mm.vol.moves_used |= 1 << ms;
            mm.pp[ms as usize] = mm.pp[ms as usize].saturating_sub(1);
        }
        {
            let mm = self.mm(p);
            mm.last_move = Some(mid);
            mm.last_move_loc = target_loc;
            mm.move_this_turn = Some(mid);
        }
        let it = self.item(p);
        if d.item(it).is_choice && self.m(p).vol.choice_lock.is_none() && mid != k.m_struggle {
            self.mm(p).vol.choice_lock = Some(mid);
        }
        // frz's onModifyMove: a defrost move thaws the user once nothing else stopped it (flinch, paralysis...)
        if self.m(p).status == Status::Frz && mv.has(flags::DEFROST) {
            let mm = self.mm(p);
            mm.status = Status::None;
            mm.status_turns = 0;
            cx.add(|| format!("|-curestatus|{}|frz", self.ident(p)));
        }
        self.move_not_fail = false;
        self.move_try_ok = false;
        self.last_am = None;
        self.called_ok = None;
        let user_ti = self.m(p).team_index;
        let ok = self.use_move(cx, p, mid, target_loc, priority, locked);
        // Ally Switch moved the user: the rest of runMove follows it to its new slot
        let p = if self.mon(p).map_or(true, |m| m.team_index != user_ti)
            && self.mon(p.ally()).map_or(false, |m| m.team_index == user_ti)
        {
            p.ally()
        } else {
            p
        };
        let nf = self.move_not_fail;
        let ok_res = self.called_ok.take().unwrap_or(ok);
        self.mm_opt_failed(p, !ok_res && !nf);
        let try_ok = self.move_try_ok;
        if let Some(m) = self.mon_mut(p) {
            // useMove: a called move's own result (Sleep Talk's Flail at a Ghost) stands for the turn's
            m.move_this_turn_ok = ok_res || try_ok;
        }
        // Charge's onAfterMove: ends after an Electric move (the last active one: a called move's type)
        if let Some((amid, at)) = self.last_am {
            if at == Type::Electric && amid != k.m_charge {
                if let Some(m) = self.mon_mut(p) {
                    m.vol.charge = false;
                }
            }
        }
        // Spit Up's onAfterMove
        if mid == k.m_spitup && self.is_active_alive(p) {
            self.end_stockpile(cx, p);
        }
        // AfterMove: White Herb's and Mirror Herb's onAnyAfterMove
        let saved_b = self.move_breaker;
        self.move_breaker = self.last_breaker.take();
        self.white_herb_all(cx);
        self.mirror_herb_all(cx);
        self.move_breaker = saved_b;
        // lock bookkeeping for Outrage-likes
        if self.is_active_alive(p) {
            // (Showdown's lockedmove: a use that fails doesn't restart its duration, so the lock ends after it,
            // with confusion only on what was its last turn)
            if let Some((lm, left, loc)) = self.m(p).vol.locked_move {
                if left <= 1 || !ok {
                    self.mm(p).vol.locked_move = None;
                    if left <= 1 {
                        // lockedmove's fatigue comes in AfterMove: the berries wait for runAction's Update,
                        // which a win at the end of runMove skips
                        let d = std::mem::replace(&mut self.defer_item_update, true);
                        self.try_confuse(cx, p, None, None);
                        self.defer_item_update = d;
                    }
                } else {
                    self.mm(p).vol.locked_move = Some((lm, left - 1, loc));
                    self.mm(p).vol.lock_used = true;
                }
            } else if let Some(lm) = self.pending_lock.filter(|_| ok || mid == k.m_copycat) {
                let turns = 1 + cx.random(2) as u8; // 2-3 turns in all
                self.mm(p).vol.locked_move = Some((lm, turns, target_loc));
                self.mm(p).vol.lock_used = true;
            }
        }
        self.pending_lock = None;
        // runMove ends with resolveFaints and checkWin: a battle that just ended runs no further Update
        if self.pokemon_left(0) > 0 && self.pokemon_left(1) > 0 {
            self.update_all(cx);
        }
    }

    fn mm_opt_failed(&mut self, p: Pos, failed: bool) {
        if let Some(m) = self.mon_mut(p) {
            m.move_this_turn_failed = failed;
        }
    }

    /// A move stopped before it ran: twoturnmove's onMoveAborted ends a charge. (An Outrage-like lock stays until
    /// the end of the turn, where the residual ends it.)
    /// Charge's onMoveAborted too: an Electric move stopped ends it.
    fn clear_lock_on_fail(&mut self, p: Pos, mid: MoveId) {
        let m = self.mm(p);
        m.vol.charging = None;
        if dex().mv(mid).typ == Type::Electric && mid != ids().m_charge {
            m.vol.charge = false;
        }
    }

    fn confusion_damage(&mut self, cx: &mut Ctx, p: Pos) -> u32 {
        let m = self.m(p);
        let atk = Battle::boost_mult(m.stats[ATK] as u32, m.boosts[B_ATK]);
        let ds = if self.field.wonder_room > 0 { m.stats[SPD] } else { m.stats[DEF] };
        let def = Battle::boost_mult(ds as u32, m.boosts[B_DEF]);
        let level = m.level as u32;
        let base = ((2 * level / 5 + 2) * 40 * atk / def.max(1)) / 50 + 2;
        (base * (100 - cx.random(16)) / 100).max(1)
    }

    // ------------------------------------------------------------------ targets

    /// Showdown's getTarget (Champions version): the Pokémon the move goes at before redirection.
    fn get_target(&self, cx: &mut Ctx, p: Pos, am: &ActiveMove, loc: i8) -> Option<Pos> {
        let t = am.target;
        match t {
            Target::User | Target::AllySide | Target::AllyTeam | Target::Allies | Target::All | Target::FoeSide => return Some(p),
            Target::AdjacentAlly => {
                // aimed at its own position (after an Ally Switch): no target
                if p.from_loc(loc) == Some(p) {
                    return None;
                }
                // getTarget: the chosen ally's slot even when it holds a fainted or commanding Pokémon (the move
                // then runs TryMove, the Metronome item's count among it, and fails for want of targets)
                if let Some(q) = p.from_loc(loc).filter(|q| q.side == p.side && *q != p) {
                    if self.mon(q).is_some() {
                        return Some(q);
                    }
                }
                return self.ally_alive(p).filter(|&a| !self.m(a).vol.commanding);
            }
            Target::AdjacentAllyOrSelf => {
                if let Some(q) = p.from_loc(loc) {
                    if self.is_active_alive(q) && !self.m(q).vol.commanding {
                        return Some(q);
                    }
                }
                return Some(p);
            }
            _ => {}
        }
        if t != Target::RandomNormal {
            if let Some(q) = p.from_loc(loc) {
                if q == p && dex().mv(am.id).has(flags::FUTUREMOVE) {
                    // getTarget: a future move aimed at its own position goes at the user's own slot
                    return Some(p);
                }
                if q == p && am.id == ids().m_dragondarts {
                    // smartTarget: getAtLoc even at the user's own position (after an Ally Switch)
                    return Some(p);
                }
                if q == p && self.m(p).vol.charging.is_none() {
                    // aimed at its own position (Ally Switch): fails, but a charged move goes at a random foe
                    return None;
                }
                // (q == p: validTargetLoc refuses the user's own position, so a random foe)
                if q != p {
                    // Champions: a commanding Tatsugiri can't be targeted; a move at it goes at a random foe
                    if self.is_active_alive(q) && !self.m(q).vol.commanding {
                        return Some(q);
                    }
                    // a smart-target move (Dragon Darts) at a fainted ally goes at a random foe instead
                    if q.side == p.side && am.id != ids().m_dragondarts {
                        // a fainted (or commanding) ally: the move fails at it
                        return Some(q);
                    }
                }
            }
        }
        // random foe (Champions' getRandomTarget leaves out a commanding Tatsugiri)
        let foes: Vec<Pos> = self.foes_alive(p).filter(|&q| !self.m(q).vol.commanding).collect();
        match foes.len() {
            0 => Some(Pos::new(p.foe_side(), 0)),
            1 => Some(foes[0]),
            _ => Some(foes[cx.random(2) as usize]),
        }
    }

    /// getMoveTargets: the list hit (spread lists, redirection, Dragon Darts).
    fn get_move_targets(&self, p: Pos, am: &mut ActiveMove, target: Pos) -> Vec<Pos> {
        let k = ids();
        let mut out = vec![];
        match am.target {
            // Champions: spread moves leave out a commanding Tatsugiri
            Target::AllAdjacent => {
                if let Some(a) = self.ally_alive(p).filter(|&a| !self.m(a).vol.commanding) {
                    out.push(a);
                }
                out.extend(self.foes_alive(p).filter(|&q| !self.m(q).vol.commanding));
                // Showdown: allies first, then foes (in slot order)
                out.sort_by_key(|q| (q.side != p.side, q.slot));
            }
            Target::AllAdjacentFoes => out.extend(self.foes_alive(p).filter(|&q| !self.m(q).vol.commanding)),
            Target::Allies => {
                out.push(p);
                if let Some(a) = self.ally_alive(p).filter(|&a| !self.m(a).vol.commanding) {
                    out.push(a);
                }
                out.sort_by_key(|q| q.slot);
            }
            Target::User | Target::AllySide | Target::AllyTeam | Target::All | Target::FoeSide => out.push(p),
            _ => {
                let mut t = target;
                let gone = |q: Pos| !self.is_active_alive(q) || self.m(q).vol.commanding;
                if gone(t) && t.side != p.side {
                    // a targeted foe fainted (or is commanding): retarget at random
                    let foes: Vec<Pos> = self.foes_alive(p).filter(|&q| !self.m(q).vol.commanding).collect();
                    if foes.is_empty() {
                        // getRandomTarget falls back to the foe in slot a: redirection (Storm Drain on the
                        // user's ally) can still take the move; otherwise it finds no target
                        let f = Pos::new(1 - p.side as usize, 0);
                        if self.mon(f).is_none() {
                            return vec![];
                        }
                        t = f;
                    } else {
                        t = foes[0];
                    }
                }
                // redirection (Follow Me, Rage Powder, Lightning Rod, Storm Drain); also for moves at an ally
                let (nt, redirected) = self.redirect_ex(p, am, t);
                t = nt;
                if am.id == k.m_dragondarts && !redirected {
                    let other = t.ally();
                    if other != p && !gone(other) && !gone(t) {
                        out.push(t);
                        out.push(other);
                        return out;
                    }
                }
                if gone(t) {
                    return vec![];
                }
                out.push(t);
            }
        }
        out
    }

    /// Showdown's validTarget for a doubles battle: whether `src` could target `t` with a move of this target type.
    fn valid_target(&self, src: Pos, t: Pos, target: Target) -> bool {
        if t == src {
            return false;
        }
        match target {
            Target::Normal | Target::RandomNormal | Target::Scripted | Target::Any => true,
            Target::AdjacentAlly | Target::AdjacentAllyOrSelf => t.side == src.side,
            Target::AdjacentFoe => t.side != src.side,
            _ => false,
        }
    }

    /// The RedirectTarget event: Follow Me / Rage Powder on the user's foes (priority 1), then Lightning Rod /
    /// Storm Drain on any other active Pokémon (the last handler's answer wins, as in Showdown's runEvent).
    #[inline]
    fn redirect_before(a: (i32, u32), b: (i32, u32)) -> bool {
        a.0 > b.0 || (a.0 == b.0 && a.1 < b.1)
    }


    /// The redirection and whether a handler answered (Follow Me, Rage Powder, Lightning Rod and Storm Drain turn
    /// off Dragon Darts' smart targeting when they do).
    fn redirect_ex(&self, p: Pos, am: &ActiveMove, t: Pos) -> (Pos, bool) {
        let k = ids();
        let sa = self.ability(p);
        if sa == k.a_stalwart || sa == k.a_propellertail || am.id == k.m_snipeshot || !am.target.needs_choice() && am.target != Target::RandomNormal {
            return (t, false);
        }
        // Showdown's priorityEvent('RedirectTarget'): handlers by priority (Follow Me / Rage Powder 1, Lightning Rod /
        // Storm Drain 0), then the holder's action speed (fastest first), then the older abilityState (Showdown's
        // compareRedirectOrder, a stable sort: no random tie-break); the first that answers wins.
        let mut best: Option<((i32, u32), Pos)> = None;
        let fs = p.foe_side();
        for slot in 0..2 {
            let q = Pos::new(fs, slot);
            if !self.is_active_alive(q) {
                continue;
            }
            let m = self.m(q);
            let ok = if m.vol.follow_me {
                self.valid_target(p, q, am.target)
            } else if m.vol.rage_powder {
                let att = self.m(p);
                let powder_immune = att.has_type(Type::Grass) || sa == k.a_overcoat || self.item(p) == k.i_safetygoggles;
                !powder_immune && self.valid_target(p, q, am.target)
            } else {
                false
            };
            if ok {
                let key = (self.action_speed(q), self.m(q).ability_order);
                if best.map_or(true, |(bk, _)| Self::redirect_before(key, bk)) {
                    best = Some((key, q));
                }
            }
        }
        if let Some((_, q)) = best {
            return (q, true);
        }
        let mut r = t;
        let mut fired = false;
        // (Lightning Rod and Storm Drain are breakable: Mold Breaker's move isn't drawn)
        let draw = match am.typ {
            Type::Electric => Some(k.a_lightningrod),
            Type::Water => Some(k.a_stormdrain),
            _ => None,
        };
        if let Some(a) = draw {
            let tt = if matches!(am.target, Target::RandomNormal | Target::AdjacentFoe) { Target::Normal } else { am.target };
            for q in Battle::all_positions() {
                if q == p || !self.is_active_alive(q) || self.target_ability(q, p, am.id) != a || !self.valid_target(p, q, tt) {
                    continue;
                }
                let key = (self.action_speed(q), self.m(q).ability_order);
                if best.map_or(true, |(bk, _)| Self::redirect_before(key, bk)) {
                    best = Some((key, q));
                }
            }
            if let Some((_, q)) = best {
                r = q;
                fired = true;
            }
        }
        (r, fired)
    }

    // ------------------------------------------------------------------ useMove

    /// Returns whether the move succeeded (Showdown's moveResult).
    /// useMove: Mold Breaker's onModifyMove marks the whole move as ignoring abilities (activeMove.ignoreAbility),
    /// even once the user's ability has changed during it (Role Play onto Intimidate).
    pub fn use_move(&mut self, cx: &mut Ctx, p: Pos, mid: MoveId, loc: i8, priority: i8, locked: bool) -> bool {
        let k = ids();
        let sa = self.ability(p);
        let saved = self.move_breaker;
        self.move_breaker = if sa == k.a_moldbreaker || sa == k.a_teravolt || sa == k.a_turboblaze { Some(p) } else { None };
        let r = self.use_move_inner(cx, p, mid, loc, priority, locked);
        self.last_breaker = self.move_breaker;
        self.move_breaker = saved;
        r
    }

    fn use_move_inner(&mut self, cx: &mut Ctx, p: Pos, mid: MoveId, loc: i8, priority: i8, locked: bool) -> bool {
        let k = ids();
        let d = dex();
        let mv = d.mv(mid);
        let mut am = ActiveMove::new(mid);
        am.priority = priority;
        // the action's original target, for runMove's getTarget only (a called move gets none)
        let orig = std::mem::replace(&mut self.move_orig, 0xFF);
        self.sub_blocked_all = false;
        am.bounced = std::mem::take(&mut self.bouncing);
        let pp_caller = self.pp_caller.take();
        // setActiveMove: whatever is active when the action ends becomes battle.lastMove
        self.active_move = Some(mid);
        let sa = self.ability(p);
        if sa == k.a_longreach {
            am.flags &= !flags::CONTACT;
        }
        if sa == k.a_prankster && mv.is_status() && !am.bounced {
            am.prankster = true;
        }
        // useMoveInner: a called move takes the active (calling) move's pranksterBoosted
        if let Some(pb) = self.inherit_prankster.take() {
            if !am.bounced {
                am.prankster = pb;
            }
        }
        // ModifyType
        self.modify_type(p, &mut am);
        self.last_am = Some((mid, am.typ));
        self.mm(p).vol.last_used_type = Some(am.typ);
        // ModifyMove
        // Throat Chop's onModifyMove: a called sound move (Sleep Talk's) is stopped too
        if self.m(p).vol.throat_chop > 0 && am.has(flags::SOUND) {
            cx.add(|| format!("|cant|{}|move: Throat Chop", self.ident(p)));
            return false;
        }
        // Champions' Stalwart: its moves also get past a Substitute
        if sa == k.a_stalwart {
            am.flags |= flags::BYPASSSUB;
        }
        if sa == k.a_sheerforce && (mv.secondaries.iter().any(|_| true) || mv.has_sheer_force) {
            am.sheer_force = true;
        }
        if sa == k.a_infiltrator {
            am.infiltrates = true;
        }
        if mid == k.m_expandingforce && self.field.terrain == Terrain::Psychic && self.is_grounded(p) {
            am.target = Target::AllAdjacentFoes;
        }
        if sa == k.a_scrappy || sa == k.a_mindseye {
            am.scrappy = true;
        }
        if mid == k.m_curse {
            // onModifyMove: self for non-Ghosts; a Ghost aimed at its own side picks a random foe
            if !self.m(p).has_type(Type::Ghost) {
                am.target = Target::User;
            } else if p.from_loc(loc).map_or(true, |q| q.side == p.side) {
                am.target = Target::RandomNormal;
            }
        }
        // Stance Change (not for a Pokémon that transformed into Aegislash: it has the ability but stays as it is)
        if sa == k.a_stancechange && self.m(p).transformed.is_none() && (am.category != Category::Status || mid == k.m_kingsshield) {
            let sp = self.m(p).species;
            let want = if mid == k.m_kingsshield { k.s_aegislash } else { k.s_aegislashblade };
            if (sp == k.s_aegislash || sp == k.s_aegislashblade) && sp != want {
                self.set_species(p.side as usize, self.sides[p.side as usize].active[p.slot as usize] as usize, want);
                cx.add(|| format!("|-formechange|{}|{}", self.ident(p), dex().sp(want).name));
            }
        }
        cx.add(|| format!("|move|{}|{}", self.ident(p), mv.name));

        // getTarget: a move that tracks its target (Snipe Shot, Sky Drop, or any move of a Stalwart or Propeller Tail
        // user) goes at the Pokémon first aimed at while it is still in play, wherever an Ally Switch put it (a fainted
        // foe there: a random foe, getMoveTargets' retarget)
        let tracks = mid == k.m_snipeshot || mid == k.m_skydrop || sa == k.a_stalwart || sa == k.a_propellertail;
        let tracked = if tracks && orig != 0xFF {
            let os = (orig >> 4) as usize;
            (0..2u8).map(|sl| Pos::new(os, sl as usize)).find(|&q| self.sides[os].active[q.slot as usize] == orig & 15)
        } else {
            None
        };
        let got = match tracked {
            Some(q) if self.is_active_alive(q) => Some(q),
            Some(q) if q.side == p.side => Some(q),
            Some(_) => self.get_target(cx, p, &am, 0),
            None => self.get_target(cx, p, &am, loc),
        };
        let mut target = match got {
            Some(t) => t,
            None => {
                cx.add(|| "|-fail|notarget".into());
                return false;
            }
        };
        // Metal Burst / Comeuppance's onModifyTarget and Counter / Mirror Coat's onRedirectTarget: the last foe
        // that hurt the user (a fainted one there gets a random foe instead)
        let hit_back = if mid == k.m_counter {
            self.m(p).vol.counter_hit.filter(|_| self.m(p).vol.counter_chosen).map(|h| h.0)
        } else if mid == k.m_mirrorcoat {
            self.m(p).vol.mirror_coat_hit.filter(|_| self.m(p).vol.mirror_coat_chosen).map(|h| h.0)
        } else if mid == k.m_metalburst || mid == k.m_comeuppance {
            self.m(p).vol.last_foe_hit.map(|h| h.0)
        } else {
            None
        };
        if let Some(q) = hit_back {
            if (mid == k.m_counter || mid == k.m_mirrorcoat) && !self.is_active_alive(q) {
                // the redirect is to the slot itself: a Pokémon fainted there (not yet replaced) leaves no target
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return false;
            }
            target = if self.is_active_alive(q) { q } else { self.get_target(cx, p, &am, 0).unwrap_or(q) };
        }
        // Shell Side Arm's onModifyMove: physical when that would do more against this target (a tie: random)
        if mid == k.m_shellsidearm && self.mon(target).is_some() {
            let st = |b: &Battle, q: Pos, i: usize| -> u32 {
                // getStat(stat, false, true): stored stat, boosts (Wonder Room's swap of the defences' boosts)
                let m = b.m(q);
                let bi = if b.field.wonder_room > 0 && (i == DEF || i == SPD) { if i == DEF { SPD } else { DEF } } else { i };
                Battle::boost_mult(m.stats[i] as u32, m.boosts[bi - 1])
            };
            let lv = self.m(p).level as u32;
            let base = 2 * lv / 5 + 2;
            let phys = base * 90 * st(self, p, ATK) / st(self, target, DEF).max(1) / 50;
            let spec = base * 90 * st(self, p, SPA) / st(self, target, SPD).max(1) / 50;
            if phys > spec || (phys == spec && cx.random(2) == 0) {
                am.category = Category::Physical;
                am.flags |= flags::CONTACT;
            }
        }
        let mut targets = self.get_move_targets(p, &mut am, target);
        // Pressure (useMoveInner's DeductPP): one more PP for each foe with Pressure among the move's targets
        // (not for a bounced move: Magic Bounce and Magic Coat call useMove with a sourceEffect that has no PP)
        {
            let must = mid == k.m_spikes || mid == k.m_stealthrock || mid == k.m_toxicspikes || mid == k.m_imprison || mid == k.m_snatch;
            let pt: Vec<Pos> = if must || am.target == Target::All {
                self.foes_alive(p).collect()
            } else if matches!(am.target, Target::FoeSide | Target::AllySide | Target::AllyTeam) {
                vec![]
            } else {
                targets.iter().copied().filter(|q| q.side != p.side).collect()
            };
            let extra = pt.iter().filter(|&&q| self.ability(q) == k.a_pressure).count() as u8;
            if extra > 0 && !locked && !am.bounced {
                let pid = pp_caller.unwrap_or(mid);
                let mm = self.mm(p);
                if let Some(j) = (0..mm.nmoves as usize).find(|&j| mm.moves[j] == pid) {
                    mm.pp[j] = mm.pp[j].saturating_sub(extra);
                }
            }
        }

        // TryMove (the user's checks): Armor Tail and co., charge turns, Fake Out, Sucker Punch
        // useMoveInner: `if (targets.length) target = targets[targets.length - 1]` (after redirection) before TryMove
        let tm_target = targets.last().copied().unwrap_or(target);
        if !self.try_move(cx, p, &am, &targets, tm_target, locked, loc) {
            return false;
        }
        // Damp's onAnyTryMove: no explosions (Mold Breaker gets past it)
        if mid == k.m_explosion || mid == k.m_selfdestruct || mid == k.m_mistyexplosion {
            if let Some(q) = Battle::all_positions().into_iter().find(|&q| {
                self.is_active_alive(q) && self.ability(q) == k.a_damp && !self.ability_ignored(q, Some(p), Some(mid))
            }) {
                cx.add(|| format!("|cant|{}|ability: Damp|{}|[of] {}", self.ident(q), mv.name, self.ident(p)));
                return false;
            }
        }
        if mv.selfdestruct && (mid == k.m_explosion || mid == k.m_selfdestruct || mid == k.m_mistyexplosion || mid == k.m_memento || mid == k.m_healingwish || mid == k.m_lunardance) {
            // selfdestruct: 'always' moves faint the user before hitting
            if mid == k.m_explosion || mid == k.m_selfdestruct || mid == k.m_mistyexplosion {
                self.faint_queue_push(p);
            }
        }
        let result = match am.target {
            Target::All | Target::FoeSide | Target::AllySide | Target::AllyTeam => self.try_move_hit_field(cx, p, &am),
            _ => {
                if targets.is_empty() {
                    cx.add(|| "|-fail|notarget".into());
                    return false;
                }
                self.try_spread_move_hit(cx, p, &mut am, &mut targets)
            }
        };
        // onMoveFail: Steel Beam's recoil, High Jump Kick's and Jump Kick's crash
        if !result && self.is_active_alive(p) {
            // (none once Parental Bond's PrepareHit, before the accuracy check, has made it a two-hit move)
            let pb = self.ability(p) == k.a_parentalbond && !am.spread_hit;
            if mid == k.m_steelbeam && !pb {
                let d = (self.m(p).maxhp as f64 / 2.0).round() as u32;
                self.damage(cx, p, d.max(1), Cause::Other);
            } else if mid == k.m_highjumpkick || mid == k.m_jumpkick || mid == k.m_supercellslam || mid == k.m_axekick {
                let d = self.m(p).maxhp as u32 / 2;
                self.damage(cx, p, d.max(1), Cause::Other);
            }
        }
        if result && self.is_active_alive(p) {
            if let Some(b) = mv.self_boost {
                self.boost(cx, p, &b, Some(p), Some(mid), false);
            }
        }
        // selfdestruct 'ifHit': Memento, and Healing Wish / Lunar Dance unless they failed (no Pokémon to switch in);
        // runMoveEffects only, so not a Memento a substitute stopped
        if (mid == k.m_memento || mid == k.m_healingwish || mid == k.m_lunardance) && self.mon(p).map_or(false, |m| m.hp > 0) && result
            && !self.sub_blocked_all
        {
            self.faint_queue_push(p);
        }
        if mid == k.m_sparklingaria {
            self.sparkling_aria_after(cx, p, &am, &targets, result);
        }
        if result && self.is_active_alive(p) {
            self.after_move_self(cx, p, &am, tm_target);
            if !(am.sheer_force && self.ability(p) == k.a_sheerforce) {
                self.magician(cx, p, &am, &targets);
            }
        }
        result
    }

    /// Sparkling Aria's onAfterMove: each hit target (not the user) that got the volatile, or every one when it hit
    /// more than one, is cured of a burn; without a live user, a hit or with Sheer Force, the volatiles just go.
    fn sparkling_aria_after(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove, targets: &[Pos], result: bool) {
        let k = ids();
        let sheer = am.sheer_force && self.ability(p) == k.a_sheerforce;
        let hit: Vec<Pos> = targets.iter().copied().filter(|&t| self.mon(t).is_some()).collect();
        if self.is_active_alive(p) && result && !hit.is_empty() && !sheer {
            let n = hit.len();
            for t in hit {
                if t == p || !self.is_active_alive(t) {
                    continue;
                }
                let had = std::mem::replace(&mut self.mm(t).vol.sparkling, false);
                if (had || n > 1) && self.m(t).status == Status::Brn {
                    cx.add(|| format!("|-curestatus|{}|brn|[msg]", self.ident(t)));
                    let m = self.mm(t);
                    m.status = Status::None;
                    m.status_turns = 0;
                }
            }
        }
        for side in 0..2u8 {
            for slot in 0..2u8 {
                let q = Pos { side, slot };
                if self.mon(q).is_some() {
                    self.mm(q).vol.sparkling = false;
                }
            }
        }
    }

    /// `p`'s attack at `t` can't land as things stand: an ability absorbs it (the ally's too, where it draws the
    /// move), or its priority is refused. For `search::human`'s features.
    pub fn stopped(&self, p: Pos, t: Pos, id: MoveId) -> bool {
        let k = ids();
        let mut am = ActiveMove::new(id);
        self.modify_type(p, &mut am);
        let ally = Pos::new(t.side as usize, 1 - t.slot as usize);
        let ally = (self.is_active_alive(ally) && ally != p).then_some(ally);
        if !am.target.is_spread() && t.side != p.side {
            let draws = match am.typ {
                Type::Electric => Some(k.a_lightningrod),
                Type::Water => Some(k.a_stormdrain),
                _ => None,
            };
            if let (Some(a), Some(q)) = (draws, ally) {
                if self.target_ability(q, p, id) == a {
                    return true;
                }
            }
        }
        if t.side != p.side && (am.priority > 0 || (id == k.m_grassyglide && self.field.terrain == Terrain::Grassy && self.is_grounded(p))) {
            let wall = |q: Pos| {
                let a = self.target_ability(q, p, id);
                a == k.a_armortail || a == k.a_queenlymajesty || a == k.a_dazzling
            };
            if (self.field.terrain == Terrain::Psychic && self.is_grounded(t)) || wall(t) || ally.map_or(false, wall) {
                return true;
            }
        }
        let a = self.target_ability(t, p, id);
        (match am.typ {
            Type::Electric => a == k.a_voltabsorb || a == k.a_lightningrod || a == k.a_motordrive,
            Type::Water => a == k.a_waterabsorb || a == k.a_dryskin || a == k.a_stormdrain,
            Type::Fire => a == k.a_flashfire || a == k.a_wellbakedbody,
            Type::Grass => a == k.a_sapsipper,
            Type::Ground => a == k.a_eartheater,
            _ => false,
        }) || (am.has(flags::WIND) && a == k.a_windrider)
            || (am.has(flags::SOUND) && a == k.a_soundproof)
            || (am.has(flags::BULLET) && a == k.a_bulletproof)
            || (a == k.a_telepathy && t.side == p.side)
    }

    /// What `p`'s attack would do to `t` now, before Focus Sash and its like: one hit, without the abilities that
    /// absorb a move. For checks (`tests/matchup.rs`); the search has its own quick estimates.
    pub fn damage_of(&mut self, cx: &mut Ctx, p: Pos, t: Pos, id: MoveId) -> Option<u32> {
        let k = ids();
        let mut am = ActiveMove::new(id);
        let sa = self.ability(p);
        if sa == k.a_longreach {
            am.flags &= !flags::CONTACT;
        }
        self.modify_type(p, &mut am);
        am.sheer_force = sa == k.a_sheerforce && (!am.data().secondaries.is_empty() || am.data().has_sheer_force);
        am.scrappy = sa == k.a_scrappy || sa == k.a_mindseye;
        am.infiltrates = sa == k.a_infiltrator;
        if id == k.m_expandingforce && self.field.terrain == Terrain::Psychic && self.is_grounded(p) {
            am.target = Target::AllAdjacentFoes;
        }
        am.spread_hit = am.target.is_spread() && self.foes_alive(p).count() + (am.target == Target::AllAdjacent && self.ally_alive(p).is_some()) as usize > 1;
        self.get_damage(cx, p, t, &am).map(|r| r.damage)
    }

    fn modify_type(&self, p: Pos, am: &mut ActiveMove) {
        let k = ids();
        let sa = self.ability(p);
        let mv = dex().mv(am.id);
        if am.id == k.m_weatherball {
            am.typ = match self.weather_for(p) {
                Weather::Sun => Type::Fire,
                Weather::Rain => Type::Water,
                Weather::Sand => Type::Rock,
                Weather::Snow => Type::Ice,
                Weather::None => Type::Normal,
            };
            if sa == k.a_megasol {
                am.typ = Type::Fire;
            }
        }
        if am.id == k.m_aurawheel && self.m(p).species == k.s_morpekohangry {
            am.typ = Type::Dark;
        }
        if am.id == k.m_ragingbull {
            match dex().sp(self.m(p).species).id.as_str() {
                "taurospaldeacombat" => am.typ = Type::Fighting,
                "taurospaldeablaze" => am.typ = Type::Fire,
                "taurospaldeaaqua" => am.typ = Type::Water,
                _ => {}
            }
        }
        if am.id == k.m_terrainpulse && self.is_grounded(p) {
            am.typ = match self.field.terrain {
                Terrain::Electric => Type::Electric,
                Terrain::Grassy => Type::Grass,
                Terrain::Misty => Type::Fairy,
                Terrain::Psychic => Type::Psychic,
                Terrain::None => Type::Normal,
            };
        }
        // the -ate abilities change Normal status moves too (Pixilate's Attract is Fairy: Conversion 2, Protean and the
        // type absorbers see it)
        if am.typ == Type::Normal && am.id != k.m_weatherball && am.id != k.m_terrainpulse && am.id != k.m_struggle {
            let to = if sa == k.a_pixilate {
                Some(Type::Fairy)
            } else if sa == k.a_aerilate {
                Some(Type::Flying)
            } else if sa == k.a_refrigerate {
                Some(Type::Ice)
            } else if sa == k.a_galvanize {
                Some(Type::Electric)
            } else if sa == k.a_dragonize {
                Some(Type::Dragon)
            } else {
                None
            };
            if let Some(t) = to {
                am.typ = t;
                am.type_changer = true;
            }
        }
        if sa == k.a_liquidvoice && mv.has(flags::SOUND) {
            am.typ = Type::Water;
        }
        // Electrify's onModifyType (priority -2: after the -ate abilities), not on Struggle
        if self.m(p).vol.electrify && am.id != k.m_struggle {
            am.typ = Type::Electric;
        }
        // Struggle's onModifyMove: type ???
        if am.id == k.m_struggle {
            am.typ = Type::Typeless;
        }
        let _ = M1;
    }

    /// Magician's onAfterMoveSecondarySelf: an empty-handed user takes the item of the first Pokémon it hit
    /// (Speed order), ally or foe.
    fn magician(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove, hit: &[Pos]) {
        let k = ids();
        if self.ability(p) != k.a_magician || am.category == Category::Status || am.gem || self.m(p).vol.gem || am.id == k.m_fling
            || self.m(p).item != NO_ITEM || (self.m(p).switch_flag && !self.m(p).switch_by_move)
        {
            return;
        }
        let mut list: Vec<(u32, Pos)> = hit.iter().copied().filter(|&q| q != p && self.mon(q).is_some()).map(|q| (self.speed(q), q)).collect();
        super::speed_sort(cx, &mut list, |a, b| b.0.cmp(&a.0));
        for (_, q) in list {
            if self.m(q).item == NO_ITEM || !self.item_removable(q) {
                continue;
            }
            if self.m(q).hp > 0 && self.target_ability(q, p, am.id) == k.a_stickyhold {
                cx.add(|| format!("|-activate|{}|ability: Sticky Hold", self.ident(q)));
                continue;
            }
            let it = self.take_item(q);
            self.mm(p).item = it;
            cx.add(|| format!("|-item|{}|{}|[from] ability: Magician|[of] {}", self.ident(p), dex().item(it).name, self.ident(q)));
            self.item_gained(cx, p);
            return;
        }
    }

    /// Showdown's TryMove event and the move's own onTry / onTryMove.
    fn try_move(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove, targets: &[Pos], target: Pos, locked: bool, loc: i8) -> bool {
        let k = ids();
        let mid = am.id;
        let turn2 = two_turn(mid).is_some() && self.m(p).vol.charging.is_some();
        // Pollen Puff's onTryMove: a heal-blocked user can't use it on its ally (Heal Block can come after the choice)
        if mid == k.m_pollenpuff && target.side == p.side && target != p && self.m(p).vol.heal_block > 0 {
            cx.add(|| format!("|cant|{}|move: Heal Block|Pollen Puff", self.ident(p)));
            return false;
        }
        // charging turn
        if let Some(semi) = two_turn(mid) {
            let charged = self.m(p).vol.charging.is_some();
            if charged {
                self.mm(p).vol.charging = None;
            } else {
                let w = self.move_weather(p, p);
                let skip = (matches!(mid, x if x == k.m_solarbeam || x == k.m_solarblade) && w == Weather::Sun)
                    || (mid == k.m_electroshot && w == Weather::Rain);
                if mid == k.m_electroshot || mid == k.m_meteorbeam {
                    self.boost(cx, p, &[0, 0, 1, 0, 0, 0, 0], Some(p), Some(mid), false);
                }
                if !skip {
                    if self.item(p) == k.i_powerherb {
                        self.consume_item(cx, p);
                    } else {
                        cx.add(|| format!("|-prepare|{}|{}", self.ident(p), dex().mv(mid).name));
                        // twoturnmove's onStart: a called move (no chosen location) keeps this turn's target's
                        // location (a fainted one: a random foe slot, foes(true)); a move chosen with no target
                        // keeps 0 (lastMoveTargetLoc), and its second turn picks a random target again
                        let mut loc = loc;
                        if loc == 0 && self.called_move {
                            let mut t = target;
                            if !self.is_active_alive(t) {
                                let fs: Vec<Pos> = (0..2).map(|sl| Pos::new(p.foe_side(), sl)).filter(|&q| self.mon(q).is_some()).collect();
                                if !fs.is_empty() {
                                    t = fs[cx.random(fs.len() as u32) as usize];
                                }
                            }
                            loc = p.loc_of(t);
                        }
                        self.mm(p).vol.charging = Some((mid, loc));
                        let _ = semi;
                        // twoturnmove's onStart runs PrepareHit (Protean / Libero)
                        self.protean(cx, p, am);
                        // the charge turn's result is null, not a failure (Temper Flare after a Fly Smack Down stopped)
                        self.move_not_fail = true;
                        return false;
                    }
                }
            }
        }
        // Armor Tail / Queenly Majesty / Dazzling: priority moves at their side
        if am.priority > 0 || (am.prankster && dex().mv(mid).priority >= 0 && am.priority > 0) {
            let targ_all = am.target == Target::All;
            // targetAllExceptions: of the 'all' moves only Perish Song (and Flower Shield, Rototiller) are checked
            if am.target != Target::FoeSide && !(targ_all && mid != k.m_perishsong) {
                for q in self.foes_alive(p).collect::<Vec<_>>() {
                    let qa = self.ability(q);
                    if (qa == k.a_armortail || qa == k.a_queenlymajesty || qa == k.a_dazzling) && !self.ability_ignored(q, Some(p), Some(mid)) {
                        if targ_all || target.side == q.side {
                            cx.add(|| format!("|cant|{}|ability: Armor Tail", self.ident(p)));
                            return false;
                        }
                    }
                }
            }
        }
        // the Metronome item's onTryMove (priority -2): count consecutive uses
        if self.m(p).vol.metro_off == 2 && self.m(p).item == k.i_metronome {
            // a Metronome gained since (Trick, Recycle...): its Start added the volatile again, even under Magic
            // Room (singleEvent('Start') isn't suppressed), so a move under Magic Room drops it for good below
            self.mm(p).vol.metro_off = 0;
        }
        if self.m(p).vol.metro_off != 0 {
            // gone until the Pokémon switches out
        } else if self.item(p) == k.i_metronome {
            if mid != k.m_sleeptalk && mid != k.m_copycat {
                let m = self.m(p);
                let n = if m.vol.metro_last == mid && m.move_last_turn_ok {
                    m.vol.metro_n.saturating_add(1)
                } else if turn2 {
                    if m.vol.metro_last != mid { 1 } else { m.vol.metro_n.saturating_add(1) }
                } else {
                    0
                };
                let mm = self.mm(p);
                mm.vol.metro_n = n;
                mm.vol.metro_last = mid;
            }
        } else {
            let mm = self.mm(p);
            mm.vol.metro_n = 0;
            mm.vol.metro_last = 0;
            mm.vol.metro_off = if mm.item == k.i_metronome { 1 } else { 2 };
        }
        // Last Resort's onTry (also when called by Sleep Talk): the user knows it and has used every other move
        if mid == k.m_lastresort {
            let m = self.m(p);
            let slot = m.move_slot(k.m_lastresort);
            let ok = m.nmoves >= 2
                && slot.is_some()
                && (0..m.nmoves as usize).all(|j| Some(j) == slot.map(|x| x as usize) || m.vol.moves_used & (1 << j) != 0);
            if !ok {
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return false;
            }
        }
        if (mid == k.m_fakeout || mid == k.m_firstimpression) && self.m(p).move_actions > 1 {
            cx.add(|| "|-fail|".into());
            return false;
        }
        if mid == k.m_suckerpunch || mid == k.m_thunderclap {
            let t = targets.first().copied().unwrap_or(target);
            let ok = self.is_active_alive(t)
                && !self.m(t).vol.recharge
                && self.queued_move(t).map_or(false, |a| {
                    let tm = self.m(t);
                    let id = if a.arg == 4 { k.m_struggle } else { tm.moves[a.arg as usize] };
                    !dex().mv(id).is_status() || id == k.m_mefirst
                });
            if !ok {
                cx.add(|| "|-fail|".into());
                return false;
            }
        }
        // Future Sight's onTry: a slot condition on the target's slot (fails if one is there); hits two turns later
        if mid == k.m_futuresight {
            let t = targets.first().copied().unwrap_or(target);
            let ts = t.side as usize;
            if self.sides[ts].future[t.slot as usize].0 > 0 {
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return false;
            }
            let src = (p.side << 4) | self.m(p).team_index;
            self.sides[ts].future[t.slot as usize] = (3, src, mid);
            cx.add(|| format!("|-start|{}|move: Future Sight", self.ident(p)));
            // trySpreadMoveHit returns true for an onTry NOT_FAIL: the move counts as a success (Metronome's count)
            self.move_not_fail = true;
            self.move_try_ok = true;
            return false;
        }
        // Round's onTry: the first queued Round (either side) moves up to go next, at double power
        // Round's onTry (trySpreadMoveHit's Try: after the no-target failure)
        if mid == k.m_round && !targets.is_empty() {
            let n = self.qlen as usize;
            let found = self.queue[..n].iter().position(|a| {
                a.kind == ActionKind::Move && a.arg < 4 && {
                    let sd = &self.sides[a.side as usize];
                    sd.active[a.slot as usize] == a.mon && sd.mons[a.mon as usize].moves[a.arg as usize] == k.m_round
                }
            });
            if let Some(i) = found {
                let mut a = self.queue[i];
                a.order = 3;
                for j in (1..=i).rev() {
                    self.queue[j] = self.queue[j - 1];
                }
                self.queue[0] = a;
                let sa = self.ability(p);
                let ign = sa == k.a_moldbreaker || sa == k.a_teravolt || sa == k.a_turboblaze || self.m(p).vol.round_ignore;
                let v = &mut self.sides[a.side as usize].mons[a.mon as usize].vol;
                v.round_pending = if ign { 2 } else { 1 };
            }
        }
        // Upper Hand: the target must be about to use a damaging move of raised priority
        if mid == k.m_upperhand {
            let t = targets.first().copied().unwrap_or(target);
            let ok = self.is_active_alive(t)
                && self.queued_move(t).map_or(false, |a| {
                    let tm = self.m(t);
                    let id = if a.arg == 4 { k.m_struggle } else { tm.moves[a.arg as usize] };
                    let md = dex().mv(id);
                    // action.move.priority: after ModifyPriority (Grassy Glide in Grassy Terrain, Gale Wings)
                    a.priority > 0 && !md.is_status()
                });
            if !ok {
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return false;
            }
        }
        // Snore / Sleep Talk: only asleep (or Comatose)
        if (mid == k.m_snore || mid == k.m_sleeptalk) && self.m(p).status != Status::Slp && self.ability(p) != k.a_comatose {
            cx.add(|| format!("|-fail|{}", self.ident(p)));
            return false;
        }
        // Counter / Mirror Coat need a hit of their kind this turn (and to have been chosen), Metal Burst /
        // Comeuppance a foe's damage this turn
        let v = &self.m(p).vol;
        let no_hit = if mid == k.m_counter {
            !v.counter_chosen || v.counter_hit.is_none()
        } else if mid == k.m_mirrorcoat {
            !v.mirror_coat_chosen || v.mirror_coat_hit.is_none()
        } else if mid == k.m_metalburst || mid == k.m_comeuppance {
            !v.last_foe_hit.map_or(false, |h| h.2)
        } else {
            false
        };
        if no_hit {
            cx.add(|| format!("|-fail|{}", self.ident(p)));
            return false;
        }
        // Spit Up / Swallow need a Stockpile
        if (mid == k.m_spitup || mid == k.m_swallow) && self.m(p).vol.stockpile == 0 {
            cx.add(|| format!("|-fail|{}", self.ident(p)));
            return false;
        }
        // No Retreat's onTry: only once
        if mid == k.m_noretreat && self.m(p).vol.no_retreat {
            cx.add(|| format!("|-fail|{}", self.ident(p)));
            return false;
        }
        // Belch: only after eating a berry (Champions keeps it selectable)
        if mid == k.m_belch && !self.m(p).ate_berry {
            cx.add(|| format!("|-fail|{}", self.ident(p)));
            return false;
        }
        // Rest: fails at full HP, already asleep, or Comatose
        if mid == k.m_rest {
            let m = self.m(p);
            if m.hp >= m.maxhp || m.status == Status::Slp || self.ability(p) == k.a_comatose {
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return false;
            }
        }
        if mid == k.m_poltergeist {
            let t = targets.first().copied().unwrap_or(target);
            if !self.is_active_alive(t) || self.m(t).item == NO_ITEM {
                return false;
            }
        }
        if mid == k.m_steelroller && self.field.terrain == Terrain::None {
            return false;
        }
        // Aura Wheel's onTry: only a Morpeko (a called one fails for anyone else)
        if mid == k.m_aurawheel && dex().sp(self.m(p).species).base_species != "morpeko" {
            cx.add(|| format!("|-fail|{}|move: Aura Wheel", self.ident(p)));
            return false;
        }
        if (mid == k.m_burnup && !self.m(p).has_type(Type::Fire)) || (mid == k.m_doubleshock && !self.m(p).has_type(Type::Electric)) {
            cx.add(|| format!("|-fail|{}|move: {}", self.ident(p), dex().mv(mid).name));
            // onTryMove returns null: not a failure for Stomping Tantrum / Temper Flare
            self.move_not_fail = true;
            return false;
        }
        if (mid == k.m_auroraveil) && self.weather() != Weather::Snow {
            return false;
        }
        let _ = locked;
        true
    }

    // ------------------------------------------------------------------ field / side moves

    /// Protean / Libero's PrepareHit: the user becomes the move's type, once per switch-in.
    fn protean(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove) {
        let k = ids();
        let ab = self.ability(p);
        if (ab != k.a_protean && ab != k.a_libero) || self.m(p).vol.protean_used || am.bounced || am.typ == Type::Typeless {
            return;
        }
        // move.callsMove: the called move changes the type instead
        // (and flags.futuremove: a Future Sight or Doom Desire landing doesn't change its user's type)
        if [k.m_copycat, k.m_sleeptalk, k.m_metronome, k.m_assist, k.m_mefirst, k.m_mirrormove, k.m_naturepower, k.m_futuresight, k.m_doomdesire].contains(&am.id) {
            return;
        }
        let m = self.m(p);
        // (getTypes() counts a type Trick-or-Treat or Forest's Curse added)
        if m.types == [am.typ, Type::Typeless] && m.added_type == Type::Typeless {
            return;
        }
        let m = self.mm(p);
        m.types = [am.typ, Type::Typeless];
        m.added_type = Type::Typeless;
        m.vol.type_changed = true;
        m.vol.protean_used = true;
        let name = if ab == k.a_libero { "Libero" } else { "Protean" };
        cx.add(|| format!("|-start|{}|typechange|{:?}|[from] ability: {}", self.ident(p), am.typ, name));
    }

    fn try_move_hit_field(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove) -> bool {
        let k = ids();
        let mid = am.id;
        let mv = dex().mv(mid);
        let side = p.side as usize;
        let foe = p.foe_side();
        // stalling side moves (Wide Guard, Quick Guard)
        if mv.stalling && !self.stall_check(cx, p) {
            return false;
        }
        self.protean(cx, p, am);
        // Magic Bounce / Magic Coat on the foe side (onAllyTryHitSide)
        // the event's target is the first foe (foes(true)[0]); each handler checks that one's semi-invulnerability,
        // not its own holder's (a Magic Bounce Pokémon underground from Dig still bounces it)
        let ev_t = if self.sides[foe].active[0] != NONE { Pos::new(foe, 0) } else { Pos::new(foe, 1) };
        let ev_hidden = self.sides[foe].active[ev_t.slot as usize] != NONE && self.is_semi_invulnerable(ev_t, p);
        if am.has(flags::REFLECTABLE) && am.target == Target::FoeSide && !am.bounced && !ev_hidden {
            for slot in 0..2 {
                let q = Pos::new(foe, slot);
                if !self.is_active_alive(q) {
                    continue;
                }
                let qa = self.target_ability(q, p, mid);
                if qa == k.a_magicbounce || self.m(q).vol.magic_coat {
                    self.bounce(cx, q, p, mid);
                    return false;
                }
            }
        }
        let ok = if mid == k.m_tailwind {
            if self.sides[side].cond.tailwind > 0 {
                false
            } else {
                self.sides[side].cond.tailwind = 4;
                // Wind Rider / Wind Power on the user's side
                for slot in 0..2 {
                    let q = Pos::new(side, slot);
                    if self.is_active_alive(q) && self.ability(q) == k.a_windrider {
                        self.boost(cx, q, &[1, 0, 0, 0, 0, 0, 0], Some(q), None, false);
                    }
                }
                true
            }
        } else if mid == k.m_trickroom {
            if self.field.trick_room > 0 {
                self.field.trick_room = 0;
            } else {
                self.field.trick_room = 5;
            }
            true
        } else if mid == k.m_gravity {
            if self.field.gravity > 0 {
                false
            } else {
                self.field.gravity = 5;
                // onFieldStart: pulls down anything in the air (Fly or Bounce cancelled, Magnet Rise ended)
                for q in Battle::all_positions() {
                    if !self.is_active_alive(q) {
                        continue;
                    }
                    let mut applies = false;
                    if matches!(self.m(q).vol.charging, Some((c, _)) if c == k.m_fly || c == k.m_bounce) {
                        self.mm(q).vol.charging = None;
                        self.cancel_action(q);
                        applies = true;
                    }
                    if self.m(q).vol.magnet_rise > 0 {
                        self.mm(q).vol.magnet_rise = 0;
                        applies = true;
                    }
                    if applies {
                        cx.add(|| format!("|-activate|{}|move: Gravity", self.ident(q)));
                    }
                }
                true
            }
        } else if mid == k.m_magneticflux || mid == k.m_gearup {
            // onHitSide: +1 Def and Sp. Def (Gear Up: Attack and Sp. Atk) to each Pokémon on the side with Plus or Minus
            let b: [i8; 7] = if mid == k.m_magneticflux { [0, 1, 0, 1, 0, 0, 0] } else { [1, 0, 1, 0, 0, 0, 0] };
            let mut qs: Vec<Pos> = vec![p];
            if let Some(a) = self.ally_alive(p) {
                qs.push(a);
            }
            qs.sort_by_key(|q| q.slot);
            let qs: Vec<Pos> = qs.into_iter().filter(|&q| matches!(self.ability(q), x if x == k.a_plus || x == k.a_minus)).collect();
            if qs.is_empty() {
                false
            } else {
                for q in qs {
                    self.boost(cx, q, &b, Some(p), Some(mid), false);
                }
                true
            }
        } else if mid == k.m_magicroom {
            self.field.magic_room = if self.field.magic_room > 0 { 0 } else { 5 };
            true
        } else if mid == k.m_wonderroom {
            self.field.wonder_room = if self.field.wonder_room > 0 { 0 } else { 5 };
            true
        } else if mid == k.m_wideguard {
            if !self.will_act() {
                false
            } else {
                self.sides[side].cond.wide_guard = true;
                self.add_stall(p);
                true
            }
        } else if mid == k.m_quickguard {
            if !self.will_act() {
                false
            } else {
                self.sides[side].cond.quick_guard = true;
                self.add_stall(p);
                true
            }
        } else if mid == k.m_matblock {
            if self.m(p).active_turns > 0 || !self.will_act() {
                false
            } else {
                self.sides[side].cond.mat_block = true;
                true
            }
        } else if mid == k.m_craftyshield {
            if !self.will_act() {
                false
            } else {
                self.sides[side].cond.crafty_shield = true;
                true
            }
        } else if mid == k.m_reflect || mid == k.m_lightscreen || mid == k.m_auroraveil {
            let turns = if self.item(p) == k.i_lightclay { 8 } else { 5 };
            let c = &mut self.sides[side].cond;
            let slot = if mid == k.m_reflect {
                &mut c.reflect
            } else if mid == k.m_lightscreen {
                &mut c.light_screen
            } else {
                &mut c.aurora_veil
            };
            if *slot > 0 {
                false
            } else {
                *slot = turns;
                true
            }
        } else if mid == k.m_safeguard {
            if self.sides[side].cond.safeguard > 0 {
                false
            } else {
                self.sides[side].cond.safeguard = 5;
                true
            }
        } else if mid == k.m_stealthrock {
            if self.sides[foe].cond.stealth_rock {
                false
            } else {
                self.sides[foe].cond.hazard_added(0);
                self.sides[foe].cond.stealth_rock = true;
                true
            }
        } else if mid == k.m_spikes {
            if self.sides[foe].cond.spikes >= 3 {
                false
            } else {
                self.sides[foe].cond.hazard_added(1);
                self.sides[foe].cond.spikes += 1;
                true
            }
        } else if mid == k.m_toxicspikes {
            if self.sides[foe].cond.toxic_spikes >= 2 {
                false
            } else {
                self.sides[foe].cond.hazard_added(2);
                self.sides[foe].cond.toxic_spikes += 1;
                true
            }
        } else if mid == k.m_stickyweb {
            if self.sides[foe].cond.sticky_web {
                false
            } else {
                self.sides[foe].cond.hazard_added(3);
                self.sides[foe].cond.sticky_web = true;
                true
            }
        } else if mid == k.m_haze {
            for q in Battle::all_positions() {
                if let Some(m) = self.mon_mut(q) {
                    m.boosts = [0; 7];
                }
            }
            true
        } else if mid == k.m_perishsong {
            let mut any = false;
            for q in Battle::all_positions() {
                if !self.is_active_alive(q) {
                    continue;
                }
                // onHitField runs Invulnerability and TryHit for each (Soundproof, Good as Gold)
                if self.invulnerable_to(q, p, mid) {
                    any = true;
                    continue;
                }
                let qa = self.ability(q);
                if (qa == k.a_soundproof || qa == k.a_goodasgold) && q != p && !self.ability_ignored(q, Some(p), Some(mid)) {
                    any = true;
                    continue;
                }
                // a Liquid Voice (Water) or Galvanize (Electric) Perish Song is absorbed like any move of its type
                if q != p && !self.ability_ignored(q, Some(p), Some(mid)) {
                    let h = (self.m(q).maxhp as u32 / 4).max(1);
                    let absorbed = match am.typ {
                        Type::Water if qa == k.a_waterabsorb || qa == k.a_dryskin => {
                            self.heal(cx, q, h);
                            true
                        }
                        Type::Water if qa == k.a_stormdrain => {
                            self.boost(cx, q, &[0, 0, 1, 0, 0, 0, 0], Some(q), None, false);
                            true
                        }
                        Type::Electric if qa == k.a_voltabsorb => {
                            self.heal(cx, q, h);
                            true
                        }
                        Type::Electric if qa == k.a_lightningrod => {
                            self.boost(cx, q, &[0, 0, 1, 0, 0, 0, 0], Some(q), None, false);
                            true
                        }
                        Type::Electric if qa == k.a_motordrive => {
                            self.boost(cx, q, &[0, 0, 0, 0, 1, 0, 0], Some(q), None, false);
                            true
                        }
                        _ => false,
                    };
                    if absorbed {
                        any = true;
                        continue;
                    }
                }
                if self.m(q).vol.perish == 0 {
                    self.mm(q).vol.perish = 4;
                    any = true;
                }
            }
            any
        } else if mid == k.m_fairylock {
            if self.field.fairy_lock > 0 {
                false
            } else {
                self.field.fairy_lock = 2;
                cx.add(|| "|-fieldactivate|move: Fairy Lock".into());
                true
            }
        } else if mid == k.m_teatime {
            // onHitField: every active Pokémon holding a berry (not one out of reach) eats it, even under Unnerve
            let mut eaters = Vec::new();
            for q in Battle::all_positions() {
                if !self.is_active_alive(q) {
                    continue;
                }
                if self.invulnerable_to(q, p, mid) {
                    cx.add(|| format!("|-miss|{}|{}", self.ident(p), self.ident(q)));
                    continue;
                }
                // TryHit for each: Good as Gold turns the status move away from anyone but its user
                if q != p && self.ability(q) == k.a_goodasgold && !self.ability_ignored(q, Some(p), Some(mid)) {
                    cx.add(|| format!("|-immune|{}|[from] ability: Good as Gold", self.ident(q)));
                    continue;
                }
                let it = self.m(q).item;
                if it != NO_ITEM && dex().item(it).is_berry {
                    eaters.push(q);
                }
            }
            cx.add(|| "|-fieldactivate|move: Teatime".into());
            if eaters.is_empty() {
                cx.add(|| format!("|-fail|{}|move: Teatime", self.ident(p)));
                false
            } else {
                for q in eaters {
                    if self.is_active_alive(q) && self.m(q).item != NO_ITEM {
                        self.eat_item_forced(cx, q);
                    }
                }
                true
            }
        } else if mid == k.m_courtchange {
            // swaps the listed side conditions (not the Guards); fails when neither side has one
            let has = |c: &crate::state::SideConditions| {
                c.tailwind > 0 || c.reflect > 0 || c.light_screen > 0 || c.aurora_veil > 0 || c.safeguard > 0
                    || c.mist > 0 || c.spikes > 0 || c.toxic_spikes > 0 || c.stealth_rock || c.sticky_web
                    || c.lucky_chant > 0
            };
            if !has(&self.sides[0].cond) && !has(&self.sides[1].cond) {
                false
            } else {
                let (a, b) = (self.sides[0].cond, self.sides[1].cond);
                for (s, o, n) in [(0usize, a, b), (1, b, a)] {
                    let c = &mut self.sides[s].cond;
                    let (wg, qg, mb, cs) = (o.wide_guard, o.quick_guard, o.mat_block, o.crafty_shield);
                    *c = n;
                    c.wide_guard = wg;
                    c.quick_guard = qg;
                    c.mat_block = mb;
                    c.crafty_shield = cs;
                }
                cx.add(|| "|-swapsideconditions".into());
                cx.add(|| format!("|-activate|{}|move: Court Change", self.ident(p)));
                true
            }
        } else if let Some(w) = mv.weather.as_deref() {
            let wt = Weather::parse(w);
            if wt == Weather::None {
                false
            } else {
                self.set_weather(cx, wt, Some(p))
            }
        } else if let Some(t) = mv.terrain.as_deref() {
            let tt = Terrain::parse(t);
            self.set_terrain(cx, tt, Some(p))
        } else if mv.boosts.is_some() && am.target == Target::AllySide {
            // e.g. side-wide boosts (Howl targets allies in data as 'allies')
            let b = mv.boosts.unwrap();
            let mut any = false;
            for slot in 0..2 {
                let q = Pos::new(side, slot);
                if self.is_active_alive(q) {
                    any |= self.boost(cx, q, &b, Some(p), Some(mid), false);
                }
            }
            any
        } else if am.target == Target::AllyTeam {
            // Heal Bell: cure the team; an active ally with Soundproof or Good as Gold is immune (a benched one's
            // ability is ignored); it fails when nobody was cured
            cx.add(|| format!("|-activate|{}|move: Heal Bell", self.ident(p)));
            let mut any = false;
            for i in 0..self.sides[side].n as usize {
                let q = (0..2).map(|sl| Pos::new(side, sl)).find(|&q| self.sides[side].active[q.slot as usize] == i as u8);
                if let Some(q) = q {
                    if q != p && self.sides[side].mons[i].alive() {
                        let a = self.ability(q);
                        if a == k.a_soundproof || a == k.a_goodasgold {
                            continue;
                        }
                    }
                }
                let m = &mut self.sides[side].mons[i];
                if m.status != Status::None && m.alive() {
                    m.status = Status::None;
                    m.status_turns = 0;
                    any = true;
                }
            }
            any
        } else {
            // unmodelled field move: treat as a no-op success
            true
        };
        // a field move that switches its user out (Chilly Reception): it goes even when the weather fails
        let mut ok = ok;
        if mv.self_switch && self.is_active_alive(p) && self.m(p).vol.commanded.is_none() && self.can_switch(side) {
            ok = true;
            let m = self.mm(p);
            m.switch_flag = true;
            m.switch_by_move = true;
        }
        if !ok {
            cx.add(|| format!("|-fail|{}", self.ident(p)));
        }
        ok
    }

    /// Protect-like success check (Showdown's onPrepareHit: willAct && StallMove).
    fn stall_check(&mut self, cx: &mut Ctx, p: Pos) -> bool {
        if !self.will_act() {
            self.mm(p).vol.stall_counter = 1;
            return false;
        }
        let c = self.m(p).vol.stall_counter;
        if c > 1 && !cx.chance(1, c as u32) {
            self.mm(p).vol.stall_counter = 1;
            return false;
        }
        true
    }

    fn add_stall(&mut self, p: Pos) {
        let m = self.mm(p);
        m.vol.stall_counter = if m.vol.stall_counter > 1 { (m.vol.stall_counter * 3).min(729) } else { 3 };
        m.vol.stall_active = true;
    }

    // ------------------------------------------------------------------ trySpreadMoveHit

    pub(super) fn try_spread_move_hit(&mut self, cx: &mut Ctx, p: Pos, am: &mut ActiveMove, targets: &mut Vec<Pos>) -> bool {
        let k = ids();
        let mid = am.id;
        let mv = dex().mv(mid);
        if targets.len() > 1 && mid != k.m_dragondarts {
            am.spread_hit = true;
        }
        // Try / PrepareHit: stalling moves
        if mv.stalling && !self.stall_check(cx, p) {
            cx.add(|| format!("|-fail|{}", self.ident(p)));
            return false;
        }
        if mid == k.m_fling {
            // onPrepareHit: the held item sets the power and the effect; it leaves at the next Update
            let it = self.item(p);
            let fd = dex().item(it);
            if it == NO_ITEM || fd.fling_bp == 0 || !self.item_removable(p) {
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return false;
            }
            am.base_power = fd.fling_bp;
            am.fling = it;
            self.mm(p).vol.fling = true;
        }
        self.protean(cx, p, am);
        if mid == k.m_allyswitch {
            // onPrepareHit: addVolatile('allyswitch'); a restart succeeds with chance 1/counter
            let m = self.m(p);
            if m.vol.ally_switch > 0 {
                let c = m.vol.ally_switch_counter.max(1);
                if !cx.chance(1, c as u32) {
                    self.mm(p).vol.ally_switch = 0;
                    cx.add(|| format!("|-fail|{}", self.ident(p)));
                    return false;
                }
                let mm = self.mm(p);
                mm.vol.ally_switch_counter = (c * 3).min(729);
                mm.vol.ally_switch = 2;
            } else {
                let mm = self.mm(p);
                mm.vol.ally_switch = 2;
                mm.vol.ally_switch_counter = 3;
            }
            // onHit: no ally to swap with fails without counting as a failure
            if self.ally_alive(p).is_none() {
                cx.add(|| format!("|-fail|{}|move: Ally Switch", self.ident(p)));
                self.move_not_fail = true;
                return false;
            }
        }
        let mut any_failure = false;
        // step 1: invulnerability (semi-invulnerable charging moves)
        targets.retain(|&t| {
            let ok = !self.invulnerable_to(t, p, am.id);
            if !ok {
                any_failure = true;
            }
            ok
        });
        // step 2: TryHit (protect, wide guard, absorbing abilities, terrain...)
        let mut i = 0;
        while i < targets.len() {
            let t = targets[i];
            self.move_not_fail = false;
            if !self.step_try_hit(cx, p, am, t) {
                targets.remove(i);
                any_failure |= !self.move_not_fail;
            } else {
                i += 1;
            }
        }
        // step 3: type immunity
        targets.retain(|&t| {
            let immune = if am.category == Category::Status {
                !am.ignore_immunity && self.move_immune(p, t, am)
            } else {
                self.move_immune(p, t, am)
            };
            if immune {
                any_failure = true;
                cx.add(|| format!("|-immune|{}", self.ident(t)));
            }
            !immune
        });
        // step 4: TryImmunity: Prankster vs Dark, powder vs Grass, and the move's own
        targets.retain(|&t| {
            let ok = self.step_try_immunity(p, am, t);
            if !ok {
                any_failure = true;
                cx.add(|| format!("|-immune|{}", self.ident(t)));
            }
            ok
        });
        // step 5: accuracy
        let mut i = 0;
        while i < targets.len() {
            let t = targets[i];
            // OHKO moves: a higher level, or Sheer Cold against an Ice type, is immune (no Blunder Policy)
            if mv.ohko && !self.is_semi_invulnerable(t, p) && (self.m(p).level < self.m(t).level || (mv.ohko_ice && self.m(t).has_type(Type::Ice))) {
                cx.add(|| format!("|-immune|{}|[ohko]", self.ident(t)));
                targets.remove(i);
                any_failure = true;
                continue;
            }
            if !self.accuracy_check(cx, p, am, t) {
                cx.add(|| format!("|-miss|{}|{}", self.ident(p), self.ident(t)));
                targets.remove(i);
                any_failure = true;
                if self.item(p) == k.i_blunderpolicy {
                    self.consume_item(cx, p);
                    self.boost(cx, p, &[0, 0, 0, 0, 2, 0, 0], Some(p), None, false);
                }
            } else {
                i += 1;
            }
        }
        // step 6: break protection
        if mv.breaks_protect {
            for &t in targets.iter() {
                let mut broke = false;
                if let Some(m) = self.mon_mut(t) {
                    broke = m.vol.protect != ProtectKind::None;
                    m.vol.protect = ProtectKind::None;
                }
                let c = &mut self.sides[t.side as usize].cond;
                broke |= c.wide_guard || c.quick_guard || c.mat_block || c.crafty_shield;
                c.wide_guard = false;
                c.quick_guard = false;
                c.mat_block = false;
                c.crafty_shield = false;
                if broke {
                    cx.add(|| format!("|-activate|{}|move: {}|[broken]", self.ident(t), mv.name));
                    // gen 6+: breaking a protection also ends the stall counter
                    if let Some(m) = self.mon_mut(t) {
                        m.vol.stall_counter = 1;
                        m.vol.stall_active = false;
                    }
                }
            }
        }
        // moveThisTurnResult null when every target was stopped without a failure (Protect)
        self.move_not_fail = targets.is_empty() && !any_failure;
        if targets.is_empty() {
            return false;
        }
        // step 7: the hit loop
        self.hit_loop(cx, p, am, targets)
    }

    /// Magic Bounce / Magic Coat: `t` uses the move back at `src`.
    fn bounce(&mut self, cx: &mut Ctx, t: Pos, src: Pos, mid: MoveId) {
        self.bouncing = true;
        let pri = dex().mv(mid).priority;
        let saved = self.move_not_fail;
        self.use_move(cx, t, mid, t.loc_of(src), pri, false);
        self.move_not_fail = saved;
        self.bouncing = false;
    }

    /// The Invulnerability event for a move: Helping Hand always lands; Fly / Bounce let Thunder, Hurricane, Smack
    /// Down and Thousand Arrows through, Dig Earthquake, Dive Surf and Whirlpool.
    fn invulnerable_to(&self, t: Pos, src: Pos, mid: MoveId) -> bool {
        let k = ids();
        if mid == k.m_helpinghand {
            return false;
        }
        // Commander: nothing hits a Tatsugiri inside its Dondozo (ahead of No Guard and the Toxic exception)
        if self.is_active_alive(t) && self.m(t).vol.commanding {
            return true;
        }
        if !self.is_semi_invulnerable(t, src) {
            return false;
        }
        // Toxic from a Poison type: its volatile's onSourceInvulnerability lets it through
        if mid == k.m_toxic && self.m(src).has_type(Type::Poison) {
            return false;
        }
        match self.m(t).vol.charging {
            Some((c, _)) if c == k.m_fly || c == k.m_bounce => {
                !(mid == k.m_thunder || mid == k.m_hurricane || mid == k.m_smackdown || mid == k.m_thousandarrows)
            }
            Some((c, _)) if c == k.m_dig => mid != k.m_earthquake,
            Some((c, _)) if c == k.m_dive => !(mid == k.m_surf || mid == k.m_whirlpool),
            _ => true,
        }
    }

    /// Lock-On's volatile on `src` names `t`.
    fn locked_on(&self, src: Pos, t: Pos) -> bool {
        match (self.m(src).vol.lock_on, self.mon(t)) {
            (Some((s, i, _)), Some(m)) => s == t.side && i == m.team_index,
            _ => false,
        }
    }

    fn is_semi_invulnerable(&self, t: Pos, src: Pos) -> bool {
        let k = ids();
        if t == src || !self.is_active_alive(t) {
            return false;
        }
        if (self.ability(src) == k.a_noguard && self.m(src).hp > 0) || self.ability(t) == k.a_noguard {
            return false;
        }
        if self.locked_on(src, t) {
            return false;
        }
        match self.m(t).vol.charging {
            Some((m, _)) => two_turn(m) == Some(true),
            None => false,
        }
    }

    /// TryHit: Protect and friends, Wide Guard, Quick Guard, Psychic Terrain, absorbing abilities, Good as Gold,
    /// Soundproof, Bulletproof, Magic Bounce (bounced moves just fail here), the move's own onTryHit.
    fn step_try_hit(&mut self, cx: &mut Ctx, p: Pos, am: &mut ActiveMove, t: Pos) -> bool {
        let k = ids();
        let mid = am.id;
        let mv = dex().mv(mid);
        let foe = t.side != p.side;
        if t != p {
            let tc = self.sides[t.side as usize].cond;
            // Wide Guard: spread moves
            if tc.wide_guard && (mv.target == Target::AllAdjacent || mv.target == Target::AllAdjacentFoes || am.target == Target::AllAdjacentFoes) {
                cx.add(|| format!("|-activate|{}|move: Wide Guard", self.ident(t)));
                self.move_not_fail = true;
                return false;
            }
            // Quick Guard: priority moves
            if tc.quick_guard && am.priority > 0 && am.has(flags::PROTECT) {
                self.move_not_fail = true;
                return false;
            }
            // Psychic Terrain blocks priority moves at grounded foes
            if foe && self.field.terrain == Terrain::Psychic && am.priority > 0 && self.is_grounded(t) && !self.semi_inv(t) {
                cx.add(|| format!("|-activate|{}|move: Psychic Terrain", self.ident(t)));
                return false;
            }
            // Protect-likes (TryHit priority 3, after Wide Guard, Quick Guard and Psychic Terrain's 4)
            let prot = self.m(t).vol.protect;
            if prot != ProtectKind::None && am.has(flags::PROTECT) {
                let is_status = am.category == Category::Status;
                let blocks = match prot {
                    ProtectKind::KingsShield | ProtectKind::SilkTrap | ProtectKind::Obstruct => !is_status,
                    _ => true,
                };
                if blocks {
                    // Champions: Piercing Drill / Unseen Fist hit through for a quarter with contact moves
                    let sa = self.ability(p);
                    let contact = am.has(flags::CONTACT) && self.item(p) != k.i_protectivepads && self.item(p) != k.i_punchingglove_contact(am);
                    if (sa == k.a_piercingdrill || sa == k.a_unseenfist) && am.has(flags::CONTACT) && !is_status {
                        am.z_broken |= 1 << (t.side * 2 + t.slot);
                    } else {
                        cx.add(|| format!("|-activate|{}|move: Protect", self.ident(t)));
                        self.move_not_fail = true;
                        if contact {
                            match prot {
                                ProtectKind::SpikyShield => {
                                    let d = (self.m(p).maxhp as u32 / 8).max(1);
                                    self.damage(cx, p, d, Cause::Other);
                                }
                                ProtectKind::KingsShield => {
                                    self.boost(cx, p, &[-1, 0, 0, 0, 0, 0, 0], Some(t), None, false);
                                }
                                ProtectKind::BanefulBunker => {
                                    self.try_set_status(cx, p, Status::Psn, Some(t), None);
                                }
                                ProtectKind::BurningBulwark => {
                                    self.try_set_status(cx, p, Status::Brn, Some(t), None);
                                }
                                ProtectKind::SilkTrap => {
                                    self.boost(cx, p, &[0, 0, 0, 0, -1, 0, 0], Some(t), None, false);
                                }
                                ProtectKind::Obstruct => {
                                    self.boost(cx, p, &[0, -2, 0, 0, 0, 0, 0], Some(t), None, false);
                                }
                                _ => {}
                            }
                        }
                        return false;
                    }
                }
            }
            if tc.mat_block && foe && am.category != Category::Status && am.has(flags::PROTECT) {
                self.move_not_fail = true;
                return false;
            }
            if tc.crafty_shield && am.category == Category::Status && foe && mv.target != Target::All {
                self.move_not_fail = true;
                return false;
            }
            // abilities
            let ta = self.target_ability(t, p, mid);
            if ta == k.a_sturdy && mv.ohko {
                cx.add(|| format!("|-immune|{}|[from] ability: Sturdy", self.ident(t)));
                return false;
            }
            if ta != NO_ABILITY {
                let heal_q = |b: &Battle| (b.m(t).maxhp as u32 / 4).max(1);
                if am.typ == Type::Electric && t != p {
                    if ta == k.a_voltabsorb {
                        let h = heal_q(self);
                        self.heal(cx, t, h);
                        return false;
                    }
                    if ta == k.a_lightningrod {
                        self.boost(cx, t, &[0, 0, 1, 0, 0, 0, 0], Some(t), None, false);
                        return false;
                    }
                    if ta == k.a_motordrive {
                        self.boost(cx, t, &[0, 0, 0, 0, 1, 0, 0], Some(t), None, false);
                        return false;
                    }
                }
                if am.typ == Type::Water && t != p {
                    if ta == k.a_waterabsorb || ta == k.a_dryskin {
                        let h = heal_q(self);
                        self.heal(cx, t, h);
                        return false;
                    }
                    if ta == k.a_stormdrain {
                        self.boost(cx, t, &[0, 0, 1, 0, 0, 0, 0], Some(t), None, false);
                        return false;
                    }
                }
                if am.typ == Type::Fire {
                    if ta == k.a_flashfire {
                        am.always_hit = true;
                        self.mm(t).vol.flash_fire = true;
                        cx.add(|| format!("|-start|{}|ability: Flash Fire", self.ident(t)));
                        return false;
                    }
                    if ta == k.a_wellbakedbody {
                        self.boost(cx, t, &[0, 2, 0, 0, 0, 0, 0], Some(t), None, false);
                        return false;
                    }
                }
                if am.typ == Type::Grass && ta == k.a_sapsipper {
                    self.boost(cx, t, &[1, 0, 0, 0, 0, 0, 0], Some(t), None, false);
                    return false;
                }
                if am.typ == Type::Ground && ta == k.a_eartheater {
                    let h = heal_q(self);
                    self.heal(cx, t, h);
                    return false;
                }
                if am.has(flags::WIND) && ta == k.a_windrider {
                    self.boost(cx, t, &[1, 0, 0, 0, 0, 0, 0], Some(t), None, false);
                    return false;
                }
                if am.has(flags::SOUND) && ta == k.a_soundproof {
                    return false;
                }
                if am.has(flags::BULLET) && ta == k.a_bulletproof {
                    return false;
                }
                if am.category == Category::Status && ta == k.a_goodasgold {
                    cx.add(|| format!("|-immune|{}|[from] ability: Good as Gold", self.ident(t)));
                    return false;
                }
                if am.has(flags::REFLECTABLE) && ta == k.a_magicbounce && !am.bounced && !self.is_semi_invulnerable(t, p) {
                    self.bounce(cx, t, p, mid);
                    return false;
                }
                if !foe && ta == k.a_telepathy && am.category != Category::Status {
                    cx.add(|| format!("|-activate|{}|ability: Telepathy", self.ident(t)));
                    return false;
                }
            }
            // ally Soundproof covers... (Showdown: onAllyTryHitSide for soundproof)
            if am.has(flags::REFLECTABLE) && self.m(t).vol.magic_coat && !am.bounced && !self.is_semi_invulnerable(t, p) {
                self.bounce(cx, t, p, mid);
                return false;
            }
        }
        true
    }

    /// The move's own onTryHit: Showdown runs it in spreadMoveHit (after accuracy, each hit), at the first target.
    fn move_try_hit(&mut self, p: Pos, am: &ActiveMove, t: Pos) -> bool {
        let k = ids();
        let mid = am.id;
        let _ = p;
        // the move's own onTryHit
        if mid == k.m_helpinghand {
            // fails if the ally has already moved this turn (and didn't just switch in)
            let tm = self.m(t);
            if !tm.newly_switched && self.queued_move(t).is_none() {
                return false;
            }
        }
        if mid == k.m_yawn {
            let tm = self.m(t);
            if tm.status != Status::None || tm.vol.yawn > 0 {
                return false;
            }
            // Electric Terrain's onTryAddVolatile stops it; Misty Terrain only stops the sleep when it comes
            if self.is_grounded_vs(t, p, mid) && self.field.terrain == Terrain::Electric && !self.is_semi_invulnerable(t, p) {
                return false;
            }
        }
        if mid == k.m_brickbreak || mid == k.m_psychicfangs || mid == k.m_ragingbull {
            // pokemon.side.removeSideCondition: the target's side, whoever it is
            let c = &mut self.sides[t.side as usize].cond;
            c.reflect = 0;
            c.light_screen = 0;
            c.aurora_veil = 0;
        }
        true
    }

    fn step_try_immunity(&self, p: Pos, am: &ActiveMove, t: Pos) -> bool {
        let k = ids();
        let mv = dex().mv(am.id);
        // (any category: a damaging move Copycat called with Prankster's boost is stopped too)
        if am.prankster && t.side != p.side && self.m(t).has_type(Type::Dark) && t != p && self.ability(p) == k.a_prankster {
            return false;
        }
        if am.has(flags::POWDER) && t != p {
            let tm = self.m(t);
            if tm.has_type(Type::Grass) || self.ability(t) == k.a_overcoat || self.item(t) == k.i_safetygoggles {
                return false;
            }
        }
        if am.id == k.m_leechseed && self.m(t).has_type(Type::Grass) {
            return false;
        }
        if am.id == k.m_thunderwave && (self.m(t).has_type(Type::Ground)) {
            return false;
        }
        // Endeavor's onTryImmunity: the user's HP must be lower (before accuracy and Normal Gem)
        if am.id == k.m_endeavor && self.m(p).hp >= self.m(t).hp {
            return false;
        }
        let _ = mv;
        true
    }

    fn accuracy_check(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove, t: Pos) -> bool {
        self.accuracy_check_ex(cx, p, am, t, false)
    }

    /// `later_hit`: the hit loop's own check for a multiaccuracy move's hits after the first (Population Bomb,
    /// Triple Axel), which Showdown computes apart from hitStepAccuracy.
    fn accuracy_check_ex(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove, t: Pos, later_hit: bool) -> bool {
        let k = ids();
        let mv = dex().mv(am.id);
        let mut acc = match mv.accuracy {
            None => return true,
            Some(_) if am.always_hit => return true,
            Some(a) => a as u32,
        };
        // self-targeted status moves always hit
        if mv.target == Target::User && am.category == Category::Status {
            return true;
        }
        if am.id == k.m_toxic && self.m(p).has_type(Type::Poison) {
            return true;
        }
        if (self.ability(p) == k.a_noguard && self.m(p).hp > 0) || self.ability(t) == k.a_noguard {
            return true;
        }
        if self.m(t).vol.glaive_rush > 0 {
            return true;
        }
        if self.locked_on(p, t) {
            return true;
        }
        // Minimize's onAccuracy
        if self.m(t).vol.minimize && crate::sim::damage::minimize_flag(am.id) {
            return true;
        }
        // OHKO moves skip every accuracy modifier and stage: 30 (Sheer Cold from a non-Ice user 20) + level gap
        if mv.ohko && !self.is_semi_invulnerable(t, p) {
            let base = if mv.ohko_ice && !self.m(p).has_type(Type::Ice) { 20 } else { 30 };
            let a = base + (self.m(p).level as u32).saturating_sub(self.m(t).level as u32);
            return cx.chance(a, 100);
        }
        let w = self.move_weather(p, t);
        if am.id == k.m_hurricane || am.id == k.m_thunder {
            match w {
                Weather::Rain => return true,
                Weather::Sun => acc = 50,
                _ => {}
            }
        }
        if am.id == k.m_blizzard && self.weather() == Weather::Snow {
            return true;
        }
        // ModifyAccuracy
        let mut md = M1;
        let sa = self.ability(p);
        if sa == k.a_compoundeyes {
            md = chain(md, 5325);
        }
        if sa == k.a_hustle && am.category == Category::Physical {
            md = chain(md, 3277);
        }
        if self.item(p) == k.i_widelens {
            md = chain(md, 4505);
        }
        if self.item(p) == k.i_zoomlens && self.queued_move(t).is_none() {
            md = chain(md, 4915);
        }
        let ta = self.target_ability(t, p, am.id);
        if ta == k.a_sandveil && self.weather() == Weather::Sand {
            md = chain(md, 3277);
        }
        if ta == k.a_snowcloak && self.weather() == Weather::Snow {
            md = chain(md, 3277);
        }
        if ta == k.a_tangledfeet && self.m(t).vol.confusion > 0 {
            md = chain(md, 2048);
        }
        if self.item(t) == k.i_brightpowder {
            md = chain(md, 3686);
        }
        if self.field.gravity > 0 {
            md = chain(md, 6840);
        }
        if later_hit {
            // the stages as JS doubles, accuracy and evasion apart; then ModifyAccuracy, whose chainModify
            // runEvent applies only to a whole number (90 at +1 evasion is 67.5: Gravity, Wide Lens and the rest
            // don't count); randomChance(67.5, 100) is random(100) < 67.5
            const TABLE: [f64; 7] = [1.0, 4.0 / 3.0, 5.0 / 3.0, 2.0, 7.0 / 3.0, 8.0 / 3.0, 3.0];
            let mut a = acc as f64;
            let ab = if ta == k.a_unaware { 0 } else { (self.m(p).boosts[B_ACC] as i32).clamp(-6, 6) };
            if ab > 0 {
                a *= TABLE[ab as usize];
            } else {
                a /= TABLE[(-ab) as usize];
            }
            if !mv.ignore_evasion && sa != k.a_mindseye && sa != k.a_keeneye && sa != k.a_illuminate {
                let eva = if sa == k.a_unaware && self.m(p).hp > 0 { 0 } else { (self.m(t).boosts[B_EVA] as i32).clamp(-6, 6) };
                if eva > 0 {
                    a /= TABLE[eva as usize];
                } else if eva < 0 {
                    a *= TABLE[(-eva) as usize];
                }
            }
            if md != M1 && a == a.floor() && a >= 0.0 {
                a = apply_mod(a as u32, md) as f64;
            }
            return cx.chance(a.ceil().max(0.0) as u32, 100);
        }
        if md != M1 {
            acc = apply_mod(acc, md);
        }
        // accuracy / evasion stages (Unaware on either side zeroes the other's stage)
        let mut boost = if ta == k.a_unaware { 0 } else { (self.m(p).boosts[B_ACC] as i32).clamp(-6, 6) };
        if !mv.ignore_evasion && sa != k.a_mindseye && sa != k.a_keeneye && sa != k.a_illuminate {
            let eva = if sa == k.a_unaware && self.m(p).hp > 0 { 0 } else { self.m(t).boosts[B_EVA] as i32 };
            boost -= eva;
        }
        let boost = boost.clamp(-6, 6);
        if boost > 0 {
            acc = acc * (3 + boost as u32) / 3;
        } else if boost < 0 {
            acc = acc * 3 / (3 + (-boost) as u32);
        }
        cx.chance(acc, 100)
    }

    // ------------------------------------------------------------------ hit loop

    fn hit_loop(&mut self, cx: &mut Ctx, p: Pos, am: &mut ActiveMove, targets: &mut Vec<Pos>) -> bool {
        let k = ids();
        self.struggle_sub_hit = false;
        self.no_after_mask = 0;
        let mid = am.id;
        let mv = dex().mv(mid);
        let mut hits = 1u8;
        if let Some((lo, hi)) = mv.multihit {
            if lo == 2 && hi == 5 {
                if self.ability(p) == k.a_skilllink {
                    hits = 5;
                } else {
                    hits = [2u8, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 5, 5, 5][cx.random(20) as usize];
                    if hits < 4 && self.item(p) == k.i_loadeddice {
                        hits = 5 - cx.random(2) as u8;
                    }
                }
            } else if lo == hi {
                hits = lo;
                if hits == 10 && self.item(p) == k.i_loadeddice {
                    hits -= cx.random(7) as u8;
                }
            } else {
                hits = cx.rng.range(lo as u32, hi as u32 + 1) as u8;
            }
        }
        if mid == k.m_beatup {
            // onModifyMove: the user and every party member not fainted and without a status, in side order
            let sd = &self.sides[p.side as usize];
            let me = self.m(p).team_index;
            let mut n = 0usize;
            for &ti in sd.order.iter().take(sd.n as usize) {
                let m = &sd.mons[ti as usize];
                if ti == me || (!m.fainted && m.hp > 0 && m.status == Status::None) {
                    // set.species: Palafin-Hero's set is Palafin's
                    let sp = if m.base_species == k.s_palafinhero { k.s_palafin } else { m.base_species };
                    let atk = dex().sp(sp).base[1];
                    am.beat_up[n] = (5 + atk / 10) as u8;
                    n += 1;
                }
            }
            hits = n as u8;
        }
        let smart = mid == k.m_dragondarts && targets.len() == 2;
        if smart {
            hits = 2;
        }
        // Parental Bond's onPrepareHit
        if self.ability(p) == k.a_parentalbond && am.category != Category::Status && mv.multihit.is_none() && mid != k.m_beatup
            && !am.spread_hit && !mv.has(flags::NOPARENTALBOND) && !mv.has(flags::CHARGE) && !mv.has(flags::FUTUREMOVE)
        {
            hits = 2;
            am.parental_bond = true;
        }
        let multi = mv.multihit.is_some() || mid == k.m_beatup || am.parental_bond;
        let mut total_damage = 0u32;
        let mut any_hit = false;
        let mut damage_by_target: Vec<(Pos, u32)> = targets.iter().map(|&t| (t, 0u32)).collect();
        let mut hit = 1u8;
        let mut did = vec![false; targets.len()];
        while hit <= hits {
            if !self.is_active_alive(p) && hit > 1 {
                break;
            }
            if hit > 1 && self.m(p).status == Status::Slp && !mv.sleep_usable && !self.sleep_talk_call {
                break;
            }
            let hit_targets: Vec<Pos> = if smart { vec![targets[(hit - 1) as usize]] } else { targets.clone() };
            if hit_targets.iter().all(|&t| !self.is_active_alive(t)) {
                break;
            }
            am.hit = hit;
            if mv.multiaccuracy && hit > 1 {
                let t = hit_targets[0];
                if !self.accuracy_check_ex(cx, p, am, t, true) {
                    break;
                }
            }
            // move.totalDamage so far (Innards Out adds it; a smart-target Dragon Darts doesn't)
            am.total_damage = if smart { 0 } else { total_damage };
            // (the hit list AfterMoveSecondary gets is the last hit's)
            self.no_after_mask = 0;
            let res = self.spread_move_hit(cx, p, am, &hit_targets);
            let mut any_this = false;
            for (j, &t) in hit_targets.iter().enumerate() {
                if let Some(dmg) = res[j] {
                    any_this = true;
                    let idx = targets.iter().position(|&x| x == t).unwrap();
                    did[idx] = true;
                    damage_by_target[idx].1 += dmg;
                    total_damage += dmg;
                }
            }
            if !any_this {
                break;
            }
            any_hit = true;
            self.update_all(cx);
            if !self.is_active_alive(p) && targets.len() == 1 {
                hit += 1;
                break;
            }
            hit += 1;
        }
        if hit == 1 || !any_hit {
            return false;
        }
        am.total_damage = total_damage;
        // Champions' hit loop resolves faints before recoil; the win waits unless the user fainted
        let user_down = !self.is_active_alive(p);
        // (a win here doesn't stop the loop's end: Eject Button is still used up)
        self.resolve_faints_ex(cx, user_down);
        if multi {
            let n = hit - 1;
            cx.add(|| format!("|-hitcount|{}|{}", "?", n));
        }
        // recoil
        // struggleRecoil at 0 total damage only for a target hit for 0 (not a substitute)
        if (total_damage > 0 || (am.id == k.m_struggle && !std::mem::take(&mut self.struggle_sub_hit))) && self.is_active_alive(p) {
            let hp0 = self.m(p).hp as u32;
            self.apply_recoil(cx, p, am, total_damage);
            self.emergency_exit(cx, p, hp0);
        }
        // Rage Fist counter etc.
        for &(t, dmg) in &damage_by_target {
            if self.mon(t).is_some() && t != p && dmg > 0 {
                let m = self.mm(t);
                m.times_attacked = m.times_attacked.saturating_add(if smart { 1 } else { hit - 1 });
            }
        }
        if mv.ohko && self.mon(targets[0]).map_or(true, |m| m.hp == 0) {
            cx.add(|| "|-ohko".to_string());
        }
        self.update_all(cx);
        // AfterMoveSecondary (Champions: not suppressed by Sheer Force). Showdown gathers every hit target's handlers
        // first (by the ability, item and status they hold then: a fainted target's too) and speed-sorts them
        // together: priority (Eject Button 2), the holder's speed, then status before ability before item; ties are
        // shuffled. Each then checks its own conditions as it runs.
        {
            const FRZ: u8 = 0;
            const COLORCHANGE: u8 = 1;
            const BERSERK: u8 = 2;
            const PICKPOCKET: u8 = 3;
            const EJECTBUTTON: u8 = 4;
            const REDCARD: u8 = 5;
            // (priority, speed, subOrder, target index, kind)
            let mut hs: Vec<(i8, i32, u8, usize, u8)> = vec![];
            for (j, &(t, _)) in damage_by_target.iter().enumerate() {
                if !did[j] || self.mon(t).is_none() || self.no_after_mask & (1 << (t.side * 2 + t.slot)) != 0 {
                    continue;
                }
                let m = self.m(t);
                let spd = if m.fainted { m.faint_speed } else { self.action_speed(t) };
                if m.status == Status::Frz {
                    hs.push((0, spd, 2, j, FRZ));
                }
                let ab = m.ability;
                if ab == k.a_colorchange {
                    hs.push((0, spd, 7, j, COLORCHANGE));
                } else if ab == k.a_berserk || ab == k.a_angershell {
                    hs.push((0, spd, 7, j, BERSERK));
                } else if ab == k.a_pickpocket {
                    hs.push((0, spd, 7, j, PICKPOCKET));
                }
                if m.item == k.i_ejectbutton {
                    hs.push((2, spd, 8, j, EJECTBUTTON));
                } else if m.item == k.i_redcard {
                    hs.push((0, spd, 8, j, REDCARD));
                }
            }
            super::speed_sort(cx, &mut hs, |a, b| b.0.cmp(&a.0).then(b.1.cmp(&a.1)).then(a.2.cmp(&b.2)));
            for &(_, _, _, j, kind) in hs.iter() {
                let (t, dmg) = damage_by_target[j];
                if !self.is_active_alive(t) || t == p || am.category == Category::Status {
                    continue;
                }
                match kind {
                    // Color Change: the target takes the move's type
                    COLORCHANGE => {
                        if self.ability(t) == k.a_colorchange && am.typ != Type::Typeless && !self.m(t).has_type(am.typ) {
                            let mm = self.mm(t);
                            mm.types = [am.typ, Type::Typeless];
                            mm.added_type = Type::Typeless;
                            cx.add(|| format!("|-start|{}|typechange|{:?}|[from] ability: Color Change", self.ident(t), am.typ));
                        }
                    }
                    // Berserk / Anger Shell (onAfterMoveSecondary; Champions runs it under Sheer Force too)
                    BERSERK => {
                        let ta = self.ability(t);
                        if ta == k.a_berserk || ta == k.a_angershell {
                            self.mm(t).vol.berserk_hold = false;
                            let d = if multi && !smart { total_damage } else { dmg };
                            let m = self.m(t);
                            if total_damage > 0 && 2 * m.hp as u32 <= m.maxhp as u32 && 2 * (m.hp as u32 + d) > m.maxhp as u32 {
                                if ta == k.a_berserk {
                                    self.boost(cx, t, &[0, 0, 1, 0, 0, 0, 0], Some(t), None, false);
                                } else {
                                    self.boost(cx, t, &[1, -1, 1, -1, 1, 0, 0], Some(t), None, false);
                                }
                            }
                        }
                    }
                    // frz's onAfterMoveSecondary: Scald and the like thaw the target
                    FRZ => {
                        if self.m(t).status == Status::Frz && mv.thaws_target {
                            self.cure_status(cx, t);
                        }
                    }
                    // Pickpocket: an empty-handed target takes a contact attacker's item
                    PICKPOCKET => {
                        if self.ability(t) == k.a_pickpocket && am.has(flags::CONTACT) && self.m(t).item == NO_ITEM
                            && !self.m(t).switch_flag && !self.m(t).force_switch && self.mon(p).is_some()
                            && !(self.m(p).switch_flag && !self.m(p).switch_by_move)
                            && self.m(p).item != NO_ITEM && self.item_removable(p)
                            // Sticky Hold doesn't keep a fainted holder's item (a recoil KO)
                            && (self.ability(p) != k.a_stickyhold || self.m(p).hp == 0)
                        {
                            let it = self.take_item(p);
                            self.mm(t).item = it;
                            cx.add(|| format!("|-enditem|{}|{}|[silent]|[from] ability: Pickpocket|[of] {}", self.ident(p), dex().item(it).name, self.ident(p)));
                            cx.add(|| format!("|-item|{}|{}|[from] ability: Pickpocket|[of] {}", self.ident(t), dex().item(it).name, self.ident(p)));
                            self.item_gained(cx, t);
                        }
                    }
                    EJECTBUTTON => {
                        if self.item(t) == k.i_ejectbutton
                            && !mv.has(flags::FUTUREMOVE)
                            && self.can_switch(t.side as usize)
                            && !self.m(t).force_switch
                            && !self.m(t).vol.commanding
                            && self.m(t).vol.commanded.is_none()
                            && !self.any_switch_flag()
                        {
                            let m = self.mm(t);
                            m.switch_flag = true;
                            m.switch_by_move = false;
                            self.consume_item(cx, t);
                        }
                    }
                    _ => {
                        if self.item(t) == k.i_redcard && self.is_active_alive(p) && !self.future_src_inactive && self.can_switch(p.side as usize) && !self.m(p).force_switch && !self.m(t).force_switch {
                            self.consume_item(cx, t);
                            self.drag_out(cx, p, t, None);
                        }
                    }
                }
            }
        }
        // Emergency Exit on every target still standing (the user too, for a self-targeted move): Showdown takes
        // the HP before as hurtThisTurn (the HP after the last ordinary damage this turn, none counting as 0)
        // plus the move's damage, so HP lost outside spreadDamage (a Substitute's cost) can set it off
        let single = targets.len() == 1;
        for &(t, dmg) in damage_by_target.iter() {
            if self.is_active_alive(t) {
                let m = self.m(t);
                let base = if m.hurt_this_turn { m.hurt_hp as u32 } else { 0 };
                let d = if single && !smart { total_damage } else { dmg };
                self.emergency_exit(cx, t, base + d);
            }
        }
        true
    }

    /// Eject Button's `switchFlag === true` check: a switch flag from a U-turn-like move doesn't count (Champions'
    /// Eject Button no longer cancels the attacker's switch either).
    fn any_switch_flag(&self) -> bool {
        Battle::all_positions().iter().any(|&q| self.mon(q).map_or(false, |m| m.switch_flag && !m.switch_by_move))
    }

    fn apply_recoil(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove, total: u32) {
        let k = ids();
        let mv = dex().mv(am.id);
        if am.id == k.m_struggle {
            let d = ((self.m(p).maxhp as f64 / 4.0).round() as u32).max(1);
            self.direct_damage(cx, p, d);
            return;
        }
        if mv.mind_blown_recoil {
            let d = (self.m(p).maxhp as f64 / 2.0).round() as u32;
            self.damage(cx, p, d.max(1), Cause::Other);
            return;
        }
        if let Some((n, dd)) = mv.recoil {
            if self.ability(p) == k.a_rockhead {
                return;
            }
            let r = ((total as f64 * n as f64 / dd as f64).round() as u32).max(1);
            self.damage(cx, p, r, Cause::Other);
        }
    }

    /// Red Card / Roar / Dragon Tail: the DragOut event, then Showdown's forceSwitchFlag (the Pokémon is replaced
    /// by a random benched one at the end of the action).
    fn drag_out(&mut self, cx: &mut Ctx, p: Pos, src: Pos, mid: Option<MoveId>) -> bool {
        let k = ids();
        if !self.is_active_alive(p) {
            return false;
        }
        // Commander's volatiles: onDragOut false (priority 2, before Suction Cups)
        if self.m(p).vol.commanding || self.m(p).vol.commanded.is_some() {
            return false;
        }
        let ab = self.ability(p);
        if ab == k.a_suctioncups && !self.ability_ignored(p, Some(src), mid) {
            cx.add(|| format!("|-activate|{}|ability: Suction Cups", self.ident(p)));
            return false;
        }
        if ab == k.a_guarddog && !self.ability_ignored(p, Some(src), mid) {
            return false;
        }
        if self.m(p).vol.ingrain {
            cx.add(|| format!("|-activate|{}|move: Ingrain", self.ident(p)));
            return false;
        }
        self.mm(p).force_switch = true;
        true
    }

    // ------------------------------------------------------------------ spreadMoveHit

    /// One hit on each target. Returns, per target, the damage dealt (Some(0) for a status move's success),
    /// or None where the hit failed.
    fn spread_move_hit(&mut self, cx: &mut Ctx, p: Pos, am: &mut ActiveMove, targets: &[Pos]) -> Vec<Option<u32>> {
        let k = ids();
        let mid = am.id;
        let mv = dex().mv(mid);
        let mut res: Vec<Option<u32>> = vec![Some(0); targets.len()];
        self.sub_blocked_all = false;
        let mut sub_hit = vec![false; targets.len()];
        let mut damaged: Vec<(Pos, u32, i8, bool)> = vec![];
        // the move's onTryHit, at the first target only (Champions' spreadMoveHit)
        if let Some(&t0) = targets.first() {
            if !self.move_try_hit(p, am, t0) {
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return vec![None; targets.len()];
            }
            // Uproar's onTryHit (only on a hit: after immunity and accuracy) wakes every active sleeper
            if mid == k.m_uproar {
                for q in Battle::all_positions() {
                    if self.is_active_alive(q) && self.m(q).status == Status::Slp {
                        self.cure_status(cx, q);
                    }
                }
            }
        }
        // Normal Gem's onSourceTryPrimaryHit
        if am.category != Category::Status && am.typ == Type::Normal && !am.gem && self.item(p) == k.i_normalgem
            && !mv.has(flags::PLEDGECOMBO) && targets.iter().any(|&t| t != p && self.is_active_alive(t))
        {
            cx.add(|| format!("|-enditem|{}|Normal Gem|[from] gem|[move] {}", self.ident(p), mv.name));
            self.consume_item(cx, p);
            am.gem = true;
            self.mm(p).vol.gem = true;
        }
        // TryPrimaryHit: substitutes
        let mut status_blocked = [false; 4];
        for (j, &t) in targets.iter().enumerate() {
            if !self.is_active_alive(t) {
                res[j] = None;
                continue;
            }
            if t != p && self.m(t).vol.substitute > 0 && !am.has(flags::BYPASSSUB) && !am.has(flags::SOUND) && !am.infiltrates {
                if am.category == Category::Status {
                    // the substitute's onTryPrimaryHit: getDamage is nothing for a status move, so '-fail' and null;
                    // the hit loop still counts the target (damage 0), so the move doesn't fail (moveThisTurnResult)
                    cx.add(|| format!("|-fail|{}", self.ident(p)));
                    res[j] = Some(0);
                    sub_hit[j] = true;
                    status_blocked[j] = true;
                    continue;
                }
                sub_hit[j] = true;
            }
        }
        self.sub_blocked_all = status_blocked.iter().any(|&b| b) && (0..targets.len()).all(|j| status_blocked[j] || res[j].is_none());
        // damage: every target's first
        if am.category != Category::Status {
            let mut drs = [None; 4];
            for (j, &t) in targets.iter().enumerate() {
                if res[j].is_none() {
                    continue;
                }
                // Pollen Puff at an ally heals instead
                // (onHit's NOT_FAIL when the heal does nothing: no hit, so no Red Card and the like)
                if mid == k.m_pollenpuff && t.side == p.side {
                    let h = self.m(t).maxhp as u32 / 2;
                    if self.heal(cx, t, h) == 0 {
                        // the move still counts as used (damage 0), but the target drops out of the hit list
                        sub_hit[j] = true;
                        self.no_after_mask |= 1 << (t.side * 2 + t.slot);
                    }
                    continue;
                }
                match self.get_damage(cx, p, t, am) {
                    None => {
                        res[j] = None;
                        cx.add(|| format!("|-immune|{}", self.ident(t)));
                    }
                    Some(dr) => {
                        if cx.logging() {
                            if dr.crit {
                                cx.add(|| format!("|-crit|{}", self.ident(t)));
                            }
                            if dr.type_mod > 0 {
                                cx.add(|| format!("|-supereffective|{}", self.ident(t)));
                            } else if dr.type_mod < 0 {
                                cx.add(|| format!("|-resisted|{}", self.ident(t)));
                            }
                        }
                        drs[j] = Some(dr);
                    }
                }
            }
            // then apply them (Showdown's getSpreadDamage before spreadDamage: a Fairy Aura holder knocked out by
            // the same spread move still boosts it for the other targets)
            for (j, &t) in targets.iter().enumerate() {
                match drs[j] {
                    None => {}
                    Some(dr) => {
                        if sub_hit[j] {
                            // substitute's onTryPrimaryHit: damage capped at the sub's HP, then recoil and drain
                            let sub = self.m(t).vol.substitute as u32;
                            let dmg = dr.damage.min(sub);
                            let left = sub - dmg;
                            self.mm(t).vol.substitute = left as u16;
                            if left == 0 {
                                cx.add(|| format!("|-end|{}|Substitute", self.ident(t)));
                            }
                            // the substitute's target is dropped from targetsCopy (no Eject Button after an Explosion,
                            // whose user has already fainted)
                            if dmg > 0 {
                                self.no_after_mask |= 1 << (t.side * 2 + t.slot);
                            }
                            if dmg > 0 && self.is_active_alive(p) {
                                // applyRecoilDamage: recoil, Steel Beam's half, Struggle's quarter (the hit
                                // loop's end takes no more: the substitute's target is dropped from targetsCopy)
                                if mv.recoil.is_some() || mv.mind_blown_recoil || mid == k.m_struggle {
                                    self.apply_recoil(cx, p, am, dmg);
                                }
                                if mid == k.m_struggle {
                                    self.struggle_sub_hit = true;
                                }
                                self.no_after_mask |= 1 << (t.side * 2 + t.slot);
                                if let Some((n, dd)) = mv.drain {
                                    let h = (dmg * n as u32).div_ceil(dd as u32);
                                    self.drain_heal(cx, p, t, h);
                                }
                            }
                            self.after_sub_damage(cx, p, am);
                            // runEvent('AfterSubDamage'): Air Balloon pops on a hit to the substitute
                            if self.mon(t).is_some() && self.item(t) == k.i_airballoon {
                                self.take_item(t);
                                cx.add(|| format!("|-enditem|{}|Air Balloon", self.ident(t)));
                                self.mm(t).used_item_this_turn = true;
                                self.symbiosis(cx, t);
                            }
                            res[j] = Some(0);
                            continue;
                        }
                        if self.disguise_intact(t, p, am) {
                            cx.add(|| format!("|-activate|{}|ability: Disguise", self.ident(t)));
                            self.mm(t).vol.disguise_busted = true;
                            res[j] = Some(0);
                            damaged.push((t, 0, dr.type_mod, dr.crit));
                            continue;
                        }
                        let dealt = self.damage(cx, t, dr.damage, Cause::Move(p, mid));
                        if self.mon(t).is_some() {
                            let ta = self.ability(t);
                            if ta == k.a_berserk || ta == k.a_angershell {
                                // Champions' onDamage: a single-hit move holds healing berries until AfterMoveSecondary
                                self.mm(t).vol.berserk_hold = mv.multihit.is_none() && !am.parental_bond;
                            }
                        }
                        res[j] = Some(dealt);
                        damaged.push((t, dealt, dr.type_mod, dr.crit));
                        // drain
                        if let Some((n, dd)) = mv.drain {
                            if dealt > 0 && self.is_active_alive(p) {
                                let h = (dealt as f64 * n as f64 / dd as f64).round() as u32;
                                self.drain_heal(cx, p, t, h);
                            }
                        }
                    }
                }
            }
        }
        // move effects
        for (j, &t) in targets.iter().enumerate() {
            if res[j].is_some() && sub_hit[j] && mid == k.m_pollenpuff && t.side == p.side {
                // a heal that did nothing (NOT_FAIL) still runs the 'Hit' event: a focusing ally loses its focus
                if let Some(m) = self.mon_mut(t) {
                    if m.vol.focus_punch {
                        m.vol.focus_lost = true;
                    }
                }
            }
            if res[j].is_none() || sub_hit[j] {
                continue;
            }
            let ok = self.run_move_effects(cx, p, am, t);
            if !ok && am.category == Category::Status {
                res[j] = None;
            }
            // the 'Hit' event: a Pokémon tightening its focus loses it to a damaging move
            if am.category != Category::Status {
                if let Some(m) = self.mon_mut(t) {
                    if m.vol.focus_punch {
                        m.vol.focus_lost = true;
                    }
                }
            }
            // the 'Hit' event: Anger Point maxes Attack after a critical hit (before the move's secondaries);
            // Showdown's boost({atk: 12}), a real boost, so Mirror Herb and Opportunist copy it
            if am.category != Category::Status && self.is_active_alive(t) && self.ability(t) == k.a_angerpoint
                && damaged.iter().any(|&(q, _, _, c)| q == t && c)
            {
                self.boost(cx, t, &[12, 0, 0, 0, 0, 0, 0], Some(t), None, false);
            }
            // the 'Hit' event: a target heating up for Beak Blast burns whoever touches it
            if self.mon(t).map_or(false, |m| m.vol.beak_blast) && self.is_active_alive(p) {
                let contact = am.has(flags::CONTACT) && self.item(p) != k.i_protectivepads
                    && !(self.item(p) == k.i_punchingglove && am.has(flags::PUNCH));
                if contact {
                    self.try_set_status(cx, p, Status::Brn, Some(t), None);
                }
            }
        }
        // self effects (once)
        // (selfDrops skips a target a status move's substitute stopped: false, not null)
        let any_ok = res.iter().enumerate().any(|(j, r)| r.is_some() && !status_blocked[j]);
        if any_ok && self.is_active_alive(p) {
            if let Some(b) = mv.self_boosts {
                let roll = cx.random(100);
                if mv.self_chance.map_or(true, |c| roll < c as u32) {
                    self.boost(cx, p, &b, Some(p), Some(mid), false);
                }
            }
            if let Some(v) = mv.self_volatile.as_deref() {
                self.add_self_volatile(cx, p, v, mid);
            }
            // Burn Up / Double Shock: the user loses its Fire / Electric type ('???' in its place)
            if mid == k.m_burnup || mid == k.m_doubleshock {
                let lose = if mid == k.m_burnup { Type::Fire } else { Type::Electric };
                let m = self.mm(p);
                m.added_type = Type::Typeless;
                for ty in m.types.iter_mut() {
                    if *ty == lose {
                        *ty = Type::Typeless;
                    }
                }
                cx.add(|| format!("|-start|{}|typechange|{:?}|[from] move: {}", self.ident(p), self.m(p).types, dex().mv(mid).name));
            }
        }
        // secondaries
        // the move's secondaries (none under Sheer Force), then King's Rock's (ModifyMove, after Sheer Force), then
        // Fling's (PrepareHit)
        let flinch = |chance: Option<u8>| Secondary { chance, status: None, volatile: Some("flinch".to_string()), boosts: None, self_boosts: None };
        let kings_rock = am.category != Category::Status
            && self.item(p) == k.i_kingsrock
            && (am.sheer_force || !mv.secondaries.iter().any(|s| s.volatile.as_deref() == Some("flinch")));
        // Stench: a 10% flinch, as King's Rock (one of them only)
        let kings_rock = kings_rock
            || (am.category != Category::Status && self.ability(p) == k.a_stench
                && (am.sheer_force || !mv.secondaries.iter().any(|s| s.volatile.as_deref() == Some("flinch"))));
        let fling_fd = (am.fling != NO_ITEM).then(|| dex().item(am.fling)).filter(|fd| fd.fling_status.is_some() || fd.fling_flinch);
        let extra;
        let secondaries: &[Secondary] = if kings_rock || fling_fd.is_some() {
            let mut v: Vec<Secondary> = if am.sheer_force { vec![] } else { mv.secondaries.clone() };
            if kings_rock {
                v.push(flinch(Some(10)));
            }
            if let Some(fd) = fling_fd {
                v.push(Secondary {
                    chance: None,
                    status: fd.fling_status,
                    volatile: if fd.fling_flinch { Some("flinch".to_string()) } else { None },
                    boosts: None,
                    self_boosts: None,
                });
            }
            extra = v;
            &extra
        } else if am.sheer_force {
            &[]
        } else {
            &mv.secondaries
        };
        let own_secondaries = if am.sheer_force { 0 } else { mv.secondaries.len() };
        // (no Update between the secondaries and DamagingHit: a status berry waits, Lum Berry's AfterSetStatus
        // doesn't)
        let saved_defer = self.defer_item_update;
        self.defer_item_update = true;
        if !secondaries.is_empty() {
            for (j, &t) in targets.iter().enumerate() {
                // Showdown rolls secondaries even for a target the hit knocked out (its self effects still apply)
                // A hit on a substitute still rolls them, with a null target (only self effects apply)
                if res[j].is_none() || self.mon(t).is_none() {
                    continue;
                }
                let ta = self.target_ability(t, p, mid);
                let shielded = !sub_hit[j] && t != p && (ta == k.a_shielddust || self.item(t) == k.i_covertcloak);
                for (si, sec) in secondaries.iter().enumerate() {
                    // Shield Dust / Covert Cloak's ModifySecondaries drops all but self effects (never rolled)
                    // (dustproof secondaries, Sparkling Aria's, stay)
                    if shielded && sec.self_boosts.is_none() && sec.volatile.as_deref() != Some("sparklingaria") {
                        continue;
                    }
                    let roll = cx.random(100);
                    let chance = sec.chance.unwrap_or(100) as u32;
                    let chance = if self.ability(p) == k.a_serenegrace { chance * 2 } else { chance };
                    if roll >= chance {
                        continue;
                    }
                    if let Some(sb) = sec.self_boosts {
                        if self.is_active_alive(p) {
                            self.boost(cx, p, &sb, Some(p), Some(mid), true);
                        }
                    }
                    if shielded || sub_hit[j] {
                        continue;
                    }
                    if !self.is_active_alive(t) {
                        continue;
                    }
                    if let Some(st) = sec.status {
                        self.try_set_status(cx, t, st, Some(p), Some(mid));
                    }
                    if let Some(v) = sec.volatile.as_deref() {
                        self.add_target_volatile(cx, p, t, v, mid, true, p);
                    }
                    if let Some(b) = sec.boosts {
                        self.boost(cx, t, &b, Some(p), Some(mid), true);
                    }
                    // the move's own secondary effects (not King's Rock's or Fling's)
                    if si < own_secondaries {
                        self.secondary_special(cx, p, t, mid);
                    }
                }
            }
        }
        self.defer_item_update = saved_defer;
        // force switch (Dragon Tail, Circle Throw)
        if mv.force_switch && am.category != Category::Status {
            for (j, &t) in targets.iter().enumerate() {
                if res[j].is_none() || sub_hit[j] {
                    continue;
                }
                if self.is_active_alive(t) && self.is_active_alive(p) && self.can_switch(t.side as usize) {
                    self.drag_out(cx, t, p, Some(mid));
                }
            }
        }
        // DamagingHit reactions, then the move's onAfterHit, then the user's Emergency Exit
        let user_hp = self.mon(p).map_or(0, |m| m.hp as u32);
        self.defer_item_update = true;
        for &(t, dealt, tm, crit) in &damaged {
            self.on_damaging_hit(cx, p, t, am, dealt, tm, crit);
        }
        for &(t, _, _, _) in &damaged {
            self.ko_effects(cx, p, t);
        }
        for &(t, _, _, _) in &damaged {
            self.after_hit(cx, p, t, am);
        }
        // (the user's Emergency Exit comes before a berry can bring it back over half)
        if !damaged.is_empty() {
            self.emergency_exit(cx, p, user_hp);
        }
        self.defer_item_update = false;
        // the hit's Update (eachEvent: by speed): status berries held back above
        if !damaged.is_empty() {
            let mut ps: Vec<Pos> = Battle::all_positions().into_iter().filter(|&q| self.is_active_alive(q)).collect();
            ps.sort_by_key(|&q| std::cmp::Reverse(self.action_speed(q)));
            for q in ps {
                if self.is_active_alive(q) {
                    self.update_items(cx, q);
                }
            }
        }
        // Poison Touch (attacker), Rocky Helmet etc. are in on_damaging_hit
        // self-switch (U-turn, Parting Shot...)
        if mv.self_switch && self.is_active_alive(p) && self.can_switch(p.side as usize) && self.m(p).vol.commanded.is_none() {
            let parting_ok = !(mid == k.m_partingshot) || res.iter().any(|r| r.is_some());
            if parting_ok && any_ok {
                let m = self.mm(p);
                m.switch_flag = true;
                m.switch_by_move = true;
                // (a failed Shed Tail or Baton Pass passes nothing to a later plain switch)
                if mid == k.m_batonpass {
                    m.vol.baton_pass = true;
                }
                if mid == k.m_shedtail {
                    m.vol.shed_tail = true;
                }
            }
        }
        res
    }

    /// Showdown's runMoveEffects for one target: the move's main effect.
    fn run_move_effects(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove, t: Pos) -> bool {
        let k = ids();
        let mid = am.id;
        let mv = dex().mv(mid);
        let mut ok = am.category != Category::Status;
        let mut did_something = false;
        // Steel Roller's onHit (runs on a target the hit knocked out too)
        if mid == k.m_steelroller && self.field.terrain != Terrain::None {
            self.clear_terrain(cx);
        }
        // Jaw Lock's onHit: both are trapped while the other stays (not a Ghost, not already trapped, both standing)
        if mid == k.m_jawlock && t != p && self.mon(t).is_some() && self.mon(p).is_some() {
            let (a, b) = (self.m(p), self.m(t));
            if a.hp > 0 && b.hp > 0 && !a.has_type(Type::Ghost) && !b.has_type(Type::Ghost) && !a.vol.trapped && !b.vol.trapped {
                let (pi, ti) = (a.team_index, b.team_index);
                let mp = self.mm(p);
                mp.vol.trapped = true;
                mp.vol.trap_source = Some((t.side, ti));
                let mt = self.mm(t);
                mt.vol.trapped = true;
                mt.vol.trap_source = Some((p.side, pi));
                cx.add(|| format!("|-activate|{}|trapped", self.ident(p)));
                cx.add(|| format!("|-activate|{}|trapped", self.ident(t)));
            }
        }
        // Bug Bite / Pluck's onHit: the user steals the target's berry and eats it
        // (takeItem: Sticky Hold keeps the berry of a holder still standing)
        let sticky = self.mon(t).map_or(false, |m| m.hp > 0) && t != p && self.target_ability(t, p, mid) == k.a_stickyhold;
        if sticky && (mid == k.m_bugbite || mid == k.m_pluck) && self.mon(t).map_or(false, |m| dex().item(m.item).is_berry) && self.is_active_alive(p) {
            cx.add(|| format!("|-activate|{}|ability: Sticky Hold", self.ident(t)));
        }
        if (mid == k.m_bugbite || mid == k.m_pluck) && self.is_active_alive(p) && self.mon(t).is_some() && t != p && !sticky {
            let it = self.m(t).item;
            if it != NO_ITEM && dex().item(it).is_berry {
                self.take_item(t);
                cx.add(|| format!("|-enditem|{}|{}|[from] stealeat|[move] {}|[of] {}", self.ident(t), dex().item(it).name, mv.name, self.ident(p)));
                // the berry's singleEvent('Eat') is suppressed while the eater ignores items (Magic Room, Klutz)
                if !self.ignoring_item(p) {
                    self.eat_berry_effect(cx, p, it);
                }
                self.mm(p).ate_berry = true;
            }
        }
        // Fling's onHit with a berry: the target eats it (the berry's Eat, not eatItem: Unnerve doesn't stop it)
        if am.fling != NO_ITEM && dex().item(am.fling).is_berry && self.is_active_alive(t) && !self.ignoring_item(t) {
            self.eat_berry_effect(cx, t, am.fling);
            // the EatItem event (no effect: not Bug Bite or Pluck): Cud Chew eats it again at a later end of turn
            if self.is_active_alive(t) && self.ability(t) == k.a_cudchew {
                let counter = if self.qlen == 0 { 1 } else { 2 };
                self.mm(t).vol.cud_chew = Some((am.fling, counter));
            }
        }
        // the item's fling.effect: White Herb clears the target's drops, Mental Herb its move-restricting
        // volatiles
        if am.fling == k.i_whiteherb && self.is_active_alive(t) {
            for b in self.mm(t).boosts.iter_mut() {
                if *b < 0 {
                    *b = 0;
                }
            }
            cx.add(|| format!("|-clearnegativeboost|{}|[silent]", self.ident(t)));
        } else if am.fling == k.i_mentalherb && self.is_active_alive(t) {
            let v = &mut self.mm(t).vol;
            v.attract = None;
            v.taunt_turns = 0;
            v.encore_turns = 0;
            v.disable_turns = 0;
            v.torment = false;
            v.heal_block = 0;
        }
        if !self.is_active_alive(t) {
            return ok;
        }
        // Clear Smog's onHit
        if mid == k.m_clearsmog {
            self.mm(t).boosts = [0; 7];
            cx.add(|| format!("|-clearboost|{}", self.ident(t)));
        }
        // special moves
        if let Some(r) = self.special_effect(cx, p, t, am) {
            return r;
        }
        if let Some(mut b) = mv.boosts {
            if mid == k.m_growth && self.move_weather(p, p) == Weather::Sun {
                // Growth's onModifyMove: +2 in sun
                for x in b.iter_mut() {
                    *x *= 2;
                }
            }
            // (moveHit combines the effects' results: Swagger's confusion still comes when the boost can't)
            if self.boost(cx, t, &b, Some(p), Some(mid), false) {
                did_something = true;
            }
        }
        if let Some((n, d)) = mv.heal {
            let m = self.m(t);
            if m.hp >= m.maxhp {
                return false;
            }
            let amt = (m.maxhp as f64 * n as f64 / d as f64).round() as u32;
            self.heal(cx, t, amt);
            did_something = true;
        }
        if let Some(st) = mv.status {
            if !self.try_set_status(cx, t, st, Some(p), Some(mid)) {
                if am.category == Category::Status && !did_something && mv.volatile.is_none() {
                    cx.add(|| format!("|-fail|{}", self.ident(t)));
                    return false;
                }
            } else {
                did_something = true;
            }
        }
        if let Some(v) = mv.volatile.as_deref() {
            if self.add_target_volatile(cx, p, t, v, mid, false, p) {
                did_something = true;
            } else if am.category == Category::Status && !did_something {
                return false;
            }
        }
        if mv.force_switch && am.category == Category::Status {
            if self.can_switch(t.side as usize) && self.is_active_alive(p) {
                self.drag_out(cx, t, p, Some(mid));
                did_something = true;
            } else {
                return false;
            }
        }
        if am.category == Category::Status {
            ok = did_something || (mv.boosts.is_none() && mv.heal.is_none() && mv.status.is_none() && mv.volatile.is_none());
        }
        ok
    }

    fn add_self_volatile(&mut self, cx: &mut Ctx, p: Pos, v: &str, mid: MoveId) {
        let k = ids();
        match v {
            "mustrecharge" => {
                let v = &mut self.mm(p).vol;
                v.recharge = true;
                v.recharge_left = 2;
            }
            // (a called move's lock: Copycat's Petal Dance; the user's own is set at run_move's end)
            "lockedmove" => self.pending_lock = Some(mid),
            "uproar" => {
                if self.m(p).vol.uproar == 0 {
                    self.mm(p).vol.uproar = 3;
                    cx.add(|| format!("|-start|{}|Uproar", self.ident(p)));
                }
            }
            "roost" => self.mm(p).vol.roost = true,
            "glaiverush" => self.mm(p).vol.glaive_rush = 1,
            "charge" => self.mm(p).vol.charge = true,
            _ => {
                let _ = (cx, mid, k);
            }
        }
    }

    /// Volatile statuses from moves (main effect or secondary). Returns whether it was applied.
    /// `user`: the active move's user (Cute Charm's volatile comes from the target of that move).
    fn add_target_volatile(&mut self, cx: &mut Ctx, p: Pos, t: Pos, v: &str, mid: MoveId, secondary: bool, user: Pos) -> bool {
        let k = ids();
        // Aroma Veil's onAllyTryAddVolatile: the holder and its ally are spared these (Mold Breaker gets past it)
        if matches!(v, "attract" | "disable" | "encore" | "healblock" | "taunt" | "torment") {
            let holder = [Some(t), self.ally_alive(t)].into_iter().flatten().find(|&q| {
                self.is_active_alive(q) && self.ability(q) == k.a_aromaveil && !self.ability_ignored(q, Some(user), Some(mid))
            });
            if let Some(h) = holder {
                // the -block message only when a move adds it (Cute Charm and Cursed Body are blocked silently)
                if !secondary {
                    cx.add(|| format!("|-block|{}|ability: Aroma Veil|[of] {}", self.ident(t), self.ident(h)));
                }
                return false;
            }
        }
        match v {
            "sparklingaria" => {
                self.mm(t).vol.sparkling = true;
                true
            }
            "flinch" => {
                // flinching only works if the target hasn't moved yet
                if self.queued_move(t).is_some() {
                    let ta = self.target_ability(t, p, mid);
                    if ta == k.a_innerfocus || self.m(t).vol.focus_punch {
                        return false;
                    }
                    self.mm(t).vol.flinch = true;
                    true
                } else {
                    false
                }
            }
            "confusion" => self.try_confuse(cx, t, Some(p), Some(mid)),
            "protect" => {
                self.mm(t).vol.protect = ProtectKind::Protect;
                self.add_stall(t);
                true
            }
            "spikyshield" | "kingsshield" | "banefulbunker" | "silktrap" | "burningbulwark" | "obstruct" => {
                self.mm(t).vol.protect = match v {
                    "spikyshield" => ProtectKind::SpikyShield,
                    "kingsshield" => ProtectKind::KingsShield,
                    "banefulbunker" => ProtectKind::BanefulBunker,
                    "silktrap" => ProtectKind::SilkTrap,
                    "burningbulwark" => ProtectKind::BurningBulwark,
                    _ => ProtectKind::Obstruct,
                };
                self.add_stall(t);
                true
            }
            "endure" => {
                self.mm(t).vol.endure = true;
                self.add_stall(t);
                true
            }
            "helpinghand" => {
                self.mm(t).vol.helping_hand += 1;
                true
            }
            "followme" => {
                // onTry: activePerHalf > 1, always true in doubles
                self.mm(t).vol.follow_me = true;
                true
            }
            "ragepowder" => {
                // onTry: activePerHalf > 1, always true in doubles
                self.mm(t).vol.rage_powder = true;
                true
            }
            "taunt" => {
                let m = self.m(t);
                if m.vol.taunt_turns > 0 || self.target_ability(t, p, mid) == k.a_oblivious {
                    return false;
                }
                // 3 turns; one more if the target has already moved this turn
                let extra = if m.active_turns > 0 && self.queued_move(t).is_none() { 1 } else { 0 };
                self.mm(t).vol.taunt_turns = 3 + extra;
                self.update_items(cx, t);
                true
            }
            "encore" => {
                let m = *self.m(t);
                let Some(last) = m.last_move else { return false };
                let Some(slot) = m.move_slot(last) else { return false };
                if m.vol.encore_turns > 0 || m.pp[slot] == 0 || dex().mv(last).has(flags::FAILENCORE) {
                    return false;
                }
                let queued = self.queued_move(t).map(|a| a.arg);
                let mut turns = 3;
                match queued {
                    None => turns += 1,
                    Some(arg) if arg != slot as u8 && self.item(t) != k.i_mentalherb => {
                        // Champions: the target's action becomes the encored move, re-queued with its priority
                        self.change_move_action(cx, t, slot as u8);
                    }
                    _ => {}
                }
                let mm = self.mm(t);
                mm.vol.encore_turns = turns;
                mm.vol.encore_move = slot as u8;
                self.update_items(cx, t);
                true
            }
            "disable" => {
                let m = *self.m(t);
                let Some(last) = m.last_move else { return false };
                if m.vol.disable_turns > 0 || last == k.m_struggle {
                    return false;
                }
                // disable's onStart: not a move that is out of PP
                if m.move_slot(last).map_or(false, |sl| m.pp[sl] == 0) {
                    return false;
                }
                let extra = if self.queued_move(t).is_none() { 1 } else { 0 };
                let mm = self.mm(t);
                mm.vol.disable_turns = 4 + extra;
                mm.vol.disable_move = last;
                self.update_items(cx, t);
                true
            }
            "yawn" => {
                if self.m(t).status != Status::None {
                    return false;
                }
                // TryAddVolatile: Insomnia, Vital Spirit, Purifying Salt, Leaf Guard in sun, Sweet Veil and Flower
                // Veil (Grass) on the target or its ally, Electric Terrain, Safeguard
                let ta = self.target_ability(t, p, mid);
                let a = t.ally();
                let aa = if self.is_active_alive(a) { self.target_ability(a, p, mid) } else { NO_ABILITY };
                let grass = self.m(t).has_type(Type::Grass);
                if ta == k.a_insomnia || ta == k.a_vitalspirit || ta == k.a_purifyingsalt || ta == k.a_sweetveil
                    || aa == k.a_sweetveil || (ta == k.a_leafguard && self.move_weather(p, t) == Weather::Sun)
                    || (grass && (ta == k.a_flowerveil || aa == k.a_flowerveil))
                {
                    return false;
                }
                if self.field.terrain == Terrain::Electric && self.is_grounded_vs(t, p, mid) && !self.is_semi_invulnerable(t, p) {
                    cx.add(|| format!("|-activate|{}|move: Electric Terrain", self.ident(t)));
                    return false;
                }
                if t != p && self.sides[t.side as usize].cond.safeguard > 0 && self.ability(p) != k.a_infiltrator {
                    return false;
                }
                self.mm(t).vol.yawn = 2;
                self.mm(t).vol.yawn_own = t.side == p.side;
                true
            }
            "substitute" => {
                let m = self.m(t);
                let cost = m.maxhp / 4;
                if m.vol.substitute > 0 || m.hp <= cost {
                    return false;
                }
                let mm = self.mm(t);
                mm.hp -= cost;
                mm.vol.substitute = cost.max(1);
                // the condition's onStart ends partial trapping
                mm.vol.partial_trap = 0;
                mm.vol.ptrap_source = None;
                true
            }
            "attract" => {
                let (g1, g2) = (self.m(t).gender, self.m(p).gender);
                let ta = self.target_ability(t, p, mid);
                if self.m(t).vol.attract.is_some() || !((g1 == 'M' && g2 == 'F') || (g1 == 'F' && g2 == 'M'))
                    || ta == k.a_oblivious
                {
                    return false;
                }
                let ti = self.m(p).team_index;
                self.mm(t).vol.attract = Some((p.side, ti));
                cx.add(|| format!("|-start|{}|Attract", self.ident(t)));
                true
            }
            "leechseed" => {
                if self.m(t).vol.leech_seed.is_some() {
                    return false;
                }
                self.mm(t).vol.leech_seed = Some((p.side, p.slot));
                cx.add(|| format!("|-start|{}|move: Leech Seed", self.ident(t)));
                true
            }
            "partiallytrapped" => {
                if self.m(t).vol.partial_trap > 0 {
                    return false;
                }
                // Showdown: durationCallback random(5, 7), Grip Claw 8 (the count includes the turn it ends)
                let turns = if self.item(p) == k.i_gripclaw { 8 } else { 5 + cx.random(2) as u8 };
                let me = self.m(p).team_index;
                let big = self.item(p) == k.i_bindingband;
                let mm = self.mm(t);
                mm.vol.partial_trap = turns;
                mm.vol.ptrap_source = Some((p.side, me));
                mm.vol.ptrap_big = big;
                true
            }
            "noretreat" => {
                // onStart: addVolatile('trapped') must work (not already trapped; a Ghost gets it too, though it
                // can still switch: trapped has no type immunity, only the trapping moves' onTryHit checks Ghosts)
                let m = self.m(t);
                if m.vol.no_retreat {
                    return false;
                }
                // Champions' onStart returns nothing when the Pokémon is already trapped: the volatile stays,
                // silently (a later No Retreat fails)
                if m.vol.trapped {
                    self.mm(t).vol.no_retreat = true;
                    return true;
                }
                let mm = self.mm(t);
                mm.vol.trapped = true;
                mm.vol.no_retreat = true;
                cx.add(|| format!("|-activate|{}|trapped", self.ident(t)));
                cx.add(|| format!("|-start|{}|move: No Retreat", self.ident(t)));
                true
            }
            "saltcure" => {
                self.mm(t).vol.salt_cure = true;
                true
            }
            "syrupbomb" => {
                if self.m(t).vol.syrup_bomb > 0 {
                    return false;
                }
                let src = (p.side, self.m(p).team_index);
                let mm = self.mm(t);
                mm.vol.syrup_bomb = 4;
                mm.vol.syrup_source = Some(src);
                true
            }
            "focusenergy" => {
                // its onStart fails under Dragon Cheer
                if self.m(t).vol.focus_energy || self.m(t).vol.dragon_cheer {
                    return false;
                }
                self.mm(t).vol.focus_energy = true;
                true
            }
            "dragoncheer" => {
                // its onStart fails under Focus Energy
                if self.m(t).vol.dragon_cheer || self.m(t).vol.focus_energy {
                    return false;
                }
                self.mm(t).vol.dragon_cheer = true;
                true
            }
            "destinybond" => {
                if std::mem::take(&mut self.destiny_bond_repeat) {
                    return false;
                }
                self.mm(t).vol.destiny_bond = true;
                true
            }
            "magiccoat" => {
                self.mm(t).vol.magic_coat = true;
                true
            }
            // addVolatile fails on a volatile already there (no onRestart)
            "imprison" => {
                if self.m(t).vol.imprison {
                    return false;
                }
                self.mm(t).vol.imprison = true;
                true
            }
            "torment" => {
                if self.m(t).vol.torment {
                    return false;
                }
                self.mm(t).vol.torment = true;
                true
            }
            "healblock" => {
                // Heal Block's 5 turns, Psychic Noise's 2; onRestart fails, except for Psychic Noise (keeps the count)
                let m = self.mm(t);
                if m.vol.heal_block == 0 {
                    m.vol.heal_block = if mid == ids().m_healblock { 5 } else { 2 };
                } else if mid == ids().m_healblock {
                    return false;
                }
                true
            }
            "aquaring" => {
                if self.m(t).vol.aqua_ring {
                    return false;
                }
                self.mm(t).vol.aqua_ring = true;
                true
            }
            "magnetrise" => {
                let v = &self.m(t).vol;
                if v.magnet_rise > 0 || v.smack_down || v.ingrain {
                    return false;
                }
                self.mm(t).vol.magnet_rise = 5;
                cx.add(|| format!("|-start|{}|Magnet Rise", self.ident(t)));
                true
            }
            "ingrain" => {
                if self.m(t).vol.ingrain {
                    return false;
                }
                self.mm(t).vol.ingrain = true;
                true
            }
            "charge" => {
                self.mm(t).vol.charge = true;
                true
            }
            "laserfocus" => {
                self.mm(t).vol.laser_focus = 2;
                true
            }
            "tarshot" => {
                if self.m(t).vol.tar_shot {
                    return false;
                }
                self.mm(t).vol.tar_shot = true;
                true
            }
            "smackdown" => {
                self.smack_down_start(cx, t);
                true
            }
            "minimize" => {
                // onRestart returns null: a second Minimize adds nothing (with no boost left it fails silently)
                if self.m(t).vol.minimize {
                    return false;
                }
                self.mm(t).vol.minimize = true;
                true
            }
            "gastroacid" => {
                // (addVolatile fails on a Pokémon that already has it: a second Gastro Acid fails)
                if dex().ability(self.m(t).ability).cant_suppress || self.m(t).vol.ability_suppressed {
                    return false;
                }
                self.mm(t).vol.ability_suppressed = true;
                true
            }
            "octolock" => {
                // onTryImmunity: Ghosts can't be trapped; no onRestart
                if self.m(t).has_type(Type::Ghost) {
                    cx.add(|| format!("|-immune|{}", self.ident(t)));
                    return false;
                }
                if self.m(t).vol.octolock.is_some() {
                    return false;
                }
                let me = self.m(p).team_index;
                self.mm(t).vol.octolock = Some((p.side, me));
                cx.add(|| format!("|-start|{}|move: Octolock|[of] {}", self.ident(t), self.ident(p)));
                true
            }
            "nightmare" | "curse" | "telekinesis" | "embargo" | "electrify" | "powder" | "spotlight" => {
                let _ = secondary;
                true
            }
            "throatchop" => {
                // no onRestart: a second Throat Chop doesn't start the count again
                if self.m(t).vol.throat_chop > 0 {
                    return false;
                }
                self.mm(t).vol.throat_chop = 2;
                true
            }
            "stockpile" => {
                let n = self.m(t).vol.stockpile;
                if n >= 3 {
                    return false;
                }
                self.mm(t).vol.stockpile = n + 1;
                cx.add(|| format!("|-start|{}|stockpile{}", self.ident(t), n + 1));
                let (d0, s0) = (self.m(t).boosts[1], self.m(t).boosts[3]);
                self.boost(cx, t, &[0, 1, 0, 1, 0, 0, 0], Some(t), None, false);
                let (d1, s1) = (self.m(t).boosts[1], self.m(t).boosts[3]);
                let m = self.mm(t);
                if d1 != d0 {
                    m.vol.stockpile_def -= 1;
                }
                if s1 != s0 {
                    m.vol.stockpile_spd -= 1;
                }
                true
            }
            _ => true,
        }
    }

    /// Stockpile's onEnd: takes back the raises it gave.
    pub(super) fn end_stockpile(&mut self, cx: &mut Ctx, p: Pos) {
        let m = *self.m(p);
        if m.vol.stockpile == 0 {
            return;
        }
        if m.vol.stockpile_def != 0 || m.vol.stockpile_spd != 0 {
            self.boost(cx, p, &[0, m.vol.stockpile_def, 0, m.vol.stockpile_spd, 0, 0, 0], Some(p), None, false);
        }
        let mm = self.mm(p);
        mm.vol.stockpile = 0;
        mm.vol.stockpile_def = 0;
        mm.vol.stockpile_spd = 0;
        cx.add(|| format!("|-end|{}|Stockpile", self.ident(p)));
    }

    /// Secondary effects that are code in Showdown rather than data.
    fn secondary_special(&mut self, cx: &mut Ctx, p: Pos, t: Pos, mid: MoveId) {
        let k = ids();
        if mid == k.m_triattack {
            let st = [Status::Brn, Status::Par, Status::Frz][cx.random(3) as usize];
            self.try_set_status(cx, t, st, Some(p), Some(mid));
        } else if mid == k.m_direclaw {
            let st = [Status::Psn, Status::Par, Status::Slp][cx.random(3) as usize];
            self.try_set_status(cx, t, st, Some(p), Some(mid));
        } else if mid == k.m_throatchop {
            // addVolatile: no onRestart, so a second Throat Chop doesn't start the count again
            if self.m(t).vol.throat_chop == 0 {
                self.mm(t).vol.throat_chop = 2;
            }
        } else if mid == k.m_saltcure {
            self.mm(t).vol.salt_cure = true;
        } else if mid == k.m_burningjealousy {
            if self.m(t).stats_raised_this_turn {
                self.try_set_status(cx, t, Status::Brn, Some(p), Some(mid));
            }
        } else if mid == k.m_alluringvoice {
            if self.m(t).stats_raised_this_turn {
                self.try_confuse(cx, t, Some(p), Some(mid));
            }
        } else if mid == k.m_spiritshackle || mid == k.m_anchorshot {
            // onHit: runTrappingImmunity (Ghosts) then addVolatile('trapped') (fails if already trapped)
            if !self.m(t).has_type(Type::Ghost) && !self.m(t).vol.trapped && self.m(p).hp > 0 {
                self.mm(t).vol.trapped = true;
                let me = self.m(p).team_index;
                self.mm(t).vol.trap_source = Some((p.side, me));
                cx.add(|| format!("|-activate|{}|trapped", self.ident(t)));
            }
        } else if mid == k.m_eeriespell {
            let m = self.m(t);
            if let Some(last) = m.last_move {
                if let Some(s) = m.move_slot(last) {
                    let mm = self.mm(t);
                    mm.pp[s] = mm.pp[s].saturating_sub(3);
                }
            }
        }
    }

    /// Status moves with code in Showdown (onHit / onHitSide / special targets). Returns Some(result) when
    /// handled.
    fn special_effect(&mut self, cx: &mut Ctx, p: Pos, t: Pos, am: &ActiveMove) -> Option<bool> {
        let k = ids();
        let mid = am.id;
        let mv = dex().mv(mid);
        if mid == k.m_partingshot {
            let r = self.boost(cx, t, &[-1, 0, -1, 0, 0, 0, 0], Some(p), Some(mid), false);
            // the switch only happens if a stat went down (Mirror Armor still lets it switch)
            if !r && self.ability(t) != k.a_mirrorarmor {
                return Some(false);
            }
            return Some(true);
        }
        if mid == k.m_knockoff || mv.category != Category::Status {
            return None;
        }
        if mid == k.m_powersplit || mid == k.m_guardsplit {
            let (a, b) = if mid == k.m_powersplit { (ATK, SPA) } else { (DEF, SPD) };
            for st in [a, b] {
                let v = ((self.m(t).stats[st] as u32 + self.m(p).stats[st] as u32) / 2) as u16;
                self.mm(t).stats[st] = v;
                self.mm(p).stats[st] = v;
            }
            self.mm(t).vol.stats_changed = true;
            self.mm(p).vol.stats_changed = true;
            cx.add(|| format!("|-activate|{}|move: {}|[of] {}", self.ident(p), mv.name, self.ident(t)));
            return Some(true);
        }
        if mid == k.m_swallow {
            let layers = self.m(p).vol.stockpile.max(1);
            let maxhp = self.m(p).maxhp as u32;
            let amt = match layers {
                1 => apply_mod(maxhp, 1024),
                2 => apply_mod(maxhp, 2048),
                _ => maxhp,
            };
            let ok = self.m(p).hp < self.m(p).maxhp && self.m(p).vol.heal_block == 0;
            if ok {
                self.heal(cx, p, amt);
            } else {
                cx.add(|| format!("|-fail|{}|heal", self.ident(p)));
            }
            self.end_stockpile(cx, p);
            if !ok {
                self.move_not_fail = true;
            }
            return Some(ok);
        }
        if mid == k.m_acupressure {
            let b = self.m(t).boosts;
            let mut opts = [0usize; 7];
            let mut n = 0;
            for i in 0..7 {
                if b[i] < 6 {
                    opts[n] = i;
                    n += 1;
                }
            }
            if n == 0 {
                return Some(false);
            }
            let i = opts[cx.random(n as u32) as usize];
            let mut bb = [0i8; 7];
            bb[i] = 2;
            self.boost(cx, t, &bb, Some(p), Some(mid), false);
            return Some(true);
        }
        if mid == k.m_block || mid == k.m_meanlook || mid == k.m_spiderweb {
            // addVolatile('trapped'): fails if already trapped; Ghosts are immune
            if self.m(t).vol.trapped || self.m(t).has_type(Type::Ghost) {
                return Some(false);
            }
            let me = self.m(p).team_index;
            let mm = self.mm(t);
            mm.vol.trapped = true;
            mm.vol.trap_source = Some((p.side, me));
            cx.add(|| format!("|-activate|{}|trapped", self.ident(t)));
            return Some(true);
        }
        if mid == k.m_powertrick {
            let m = self.mm(p);
            m.stats.swap(ATK, DEF);
            m.vol.power_trick = !m.vol.power_trick;
            m.vol.stats_changed = true;
            let on = m.vol.power_trick;
            cx.add(|| format!("|{}|{}|Power Trick", if on { "-start" } else { "-end" }, self.ident(p)));
            return Some(true);
        }
        if mid == k.m_speedswap {
            let ts = self.m(t).stats[SPE];
            self.mm(t).stats[SPE] = self.m(p).stats[SPE];
            self.mm(p).stats[SPE] = ts;
            self.mm(t).vol.stats_changed = true;
            self.mm(p).vol.stats_changed = true;
            cx.add(|| format!("|-activate|{}|move: Speed Swap|[of] {}", self.ident(p), self.ident(t)));
            return Some(true);
        }
        if mid == k.m_powerswap || mid == k.m_guardswap || mid == k.m_heartswap {
            let idx: &[usize] = if mid == k.m_powerswap { &[0, 2] } else if mid == k.m_guardswap { &[1, 3] } else { &[0, 1, 2, 3, 4, 5, 6] };
            for &i in idx {
                let tb = self.m(t).boosts[i];
                self.mm(t).boosts[i] = self.m(p).boosts[i];
                self.mm(p).boosts[i] = tb;
            }
            cx.add(|| format!("|-swapboost|{}|{}|[from] move: {}", self.ident(p), self.ident(t), mv.name));
            return Some(true);
        }
        if mid == k.m_copycat {
            let Some(last) = self.last_move else { return Some(true) };
            if dex().mv(last).flags & flags::FAILCOPYCAT != 0 {
                return Some(false);
            }
            self.pp_caller = Some(mid);
            self.inherit_prankster = Some(am.prankster);
            self.called_move = true;
            let r = self.use_move(cx, p, last, 0, am.priority, false);
            self.called_ok = Some(r);
            self.called_move = false;
            return Some(true);
        }
        if mid == k.m_sleeptalk {
            let m = self.m(p);
            let mut opts = [0 as MoveId; 4];
            let mut n = 0;
            for i in 0..m.nmoves as usize {
                let f = dex().mv(m.moves[i]).flags;
                if f & (flags::NOSLEEPTALK | flags::CHARGE) == 0 {
                    opts[n] = m.moves[i];
                    n += 1;
                }
            }
            if n == 0 {
                return Some(false);
            }
            let called = opts[cx.random(n as u32) as usize];
            self.pp_caller = Some(mid);
            self.sleep_talk_call = true;
            self.inherit_prankster = Some(am.prankster);
            let r = self.use_move(cx, p, called, 0, am.priority, false);
            self.called_ok = Some(r);
            self.sleep_talk_call = false;
            return Some(true);
        }
        if mid == k.m_roost {
            let m = self.m(t);
            if m.hp >= m.maxhp {
                return Some(false);
            }
            let amt = (m.maxhp as f64 / 2.0).round() as u32;
            self.heal(cx, t, amt);
            self.mm(t).vol.roost = true;
            return Some(true);
        }
        if mid == k.m_moonlight || mid == k.m_morningsun || mid == k.m_synthesis {
            // onHit: a heal that does nothing is '-fail' and NOT_FAIL (not a failure: Stomping Tantrum isn't doubled)
            let m = self.m(t);
            if m.hp >= m.maxhp {
                cx.add(|| format!("|-fail|{}|heal", self.ident(t)));
                self.move_not_fail = true;
                return Some(false);
            }
            // Showdown: this.modify(maxhp, 0.667 / 0.5 / 0.25)
            let f = match self.move_weather(p, t) {
                Weather::Sun => 2732,
                Weather::None => 2048,
                _ => 1024,
            };
            let amt = apply_mod(m.maxhp as u32, f);
            self.heal(cx, t, amt);
            return Some(true);
        }
        if mid == k.m_shoreup {
            // onHit: a heal that does nothing is '-fail' and NOT_FAIL (not a failure: Stomping Tantrum isn't doubled)
            let m = self.m(t);
            if m.hp >= m.maxhp {
                cx.add(|| format!("|-fail|{}|heal", self.ident(t)));
                self.move_not_fail = true;
                return Some(false);
            }
            let f = if self.weather() == Weather::Sand { 2732 } else { 2048 };
            let amt = apply_mod(m.maxhp as u32, f);
            self.heal(cx, t, amt);
            return Some(true);
        }
        if mid == k.m_lifedew || mid == k.m_junglehealing || mid == k.m_lunarblessing {
            let m = self.m(t);
            // Life Dew's heal [1, 4] rounds; Jungle Healing / Lunar Blessing use this.modify(maxhp, 0.25)
            let amt = if mid == k.m_lifedew { (m.maxhp as f64 / 4.0).round() as u32 } else { apply_mod(m.maxhp as u32, 1024) };
            let healed = self.heal(cx, t, amt);
            if mid != k.m_lifedew && self.m(t).status != Status::None {
                self.cure_status(cx, t);
                return Some(true);
            }
            return Some(healed > 0);
        }
        if mid == k.m_healpulse || mid == k.m_floralhealing {
            let m = self.m(t);
            if m.hp >= m.maxhp {
                return Some(false);
            }
            // Showdown: modify(maxhp, 0.667) with Grassy Terrain, modify(maxhp, 0.75) with Mega Launcher, else ceil(maxhp / 2)
            let amt = if mid == k.m_floralhealing && self.field.terrain == Terrain::Grassy {
                apply_mod(m.maxhp as u32, 2732)
            } else if mid == k.m_healpulse && self.ability(p) == k.a_megalauncher {
                apply_mod(m.maxhp as u32, 3072)
            } else {
                (m.maxhp as u32 + 1) / 2
            };
            self.heal(cx, t, amt);
            return Some(true);
        }
        if mid == k.m_strengthsap {
            let m = self.m(t);
            if m.boosts[B_ATK] == -6 {
                return Some(false);
            }
            let atk = Battle::boost_mult(m.stats[ATK] as u32, m.boosts[B_ATK]);
            let lowered = self.boost(cx, t, &[-1, 0, 0, 0, 0, 0, 0], Some(p), Some(mid), false);
            let h = self.drain_heal(cx, p, t, atk);
            return Some(lowered || h > 0);
        }
        if mid == k.m_painsplit {
            // Showdown: both go to floor((target hp + user hp) / 2) (at least 1), each capped at its own max HP
            let (th, uh) = (self.m(t).hp as u32, self.m(p).hp as u32);
            debug_assert!(th > 0);
            let avg = ((th + uh) / 2).max(1);
            let tm = self.mm(t);
            tm.hp = avg.min(tm.maxhp as u32) as u16;
            cx.add(|| format!("|-sethp|{}|{}|[from] move: Pain Split|[silent]", self.ident(t), self.hp_str(t)));
            let um = self.mm(p);
            um.hp = avg.min(um.maxhp as u32) as u16;
            cx.add(|| format!("|-sethp|{}|{}|[from] move: Pain Split", self.ident(p), self.hp_str(p)));
            return Some(true);
        }
        if mid == k.m_bellydrum {
            let m = self.m(p);
            let cost = m.maxhp / 2;
            if m.hp <= cost || m.boosts[B_ATK] >= 6 {
                return Some(false);
            }
            self.mm(p).hp -= cost;
            cx.add(|| format!("|-damage|{}|{}", self.ident(p), self.hp_str(p)));
            // boost({atk: 12}): Contrary, Simple and Mirror Herb see it as a raise
            self.boost(cx, p, &[12, 0, 0, 0, 0, 0, 0], Some(p), Some(mid), false);
            return Some(true);
        }
        if mid == k.m_clangoroussoul {
            // onTry: hp <= maxhp * 33 / 100 fails; onTryHit: the boosts (none possible: null);
            // onHit: directDamage(maxhp * 33 / 100), truncated
            let m = self.m(p);
            if m.hp as u32 * 100 <= m.maxhp as u32 * 33 {
                return Some(false);
            }
            let cost = (m.maxhp as u32 * 33 / 100).max(1) as u16;
            if !self.boost(cx, p, &[1, 1, 1, 1, 1, 0, 0], Some(p), Some(mid), false) {
                return Some(false);
            }
            let mm = self.mm(p);
            mm.hp = mm.hp.saturating_sub(cost);
            cx.add(|| format!("|-damage|{}|{}", self.ident(p), self.hp_str(p)));
            return Some(true);
        }
        if mid == k.m_recycle {
            let m = self.m(p);
            let li = m.last_item;
            if m.item != NO_ITEM || li == NO_ITEM {
                return Some(false);
            }
            let mm = self.mm(p);
            mm.last_item = NO_ITEM;
            mm.item = li;
            mm.item_lost = false;
            cx.add(|| format!("|-item|{}|{}|[from] move: Recycle", self.ident(p), dex().item(li).name));
            self.item_gained(cx, p);
            return Some(true);
        }
        if mid == k.m_trick || mid == k.m_switcheroo {
            // onTryImmunity: a Sticky Hold target is immune
            if self.target_ability(t, p, mid) == k.a_stickyhold {
                cx.add(|| format!("|-immune|{}", self.ident(t)));
                return Some(false);
            }
            if !self.item_removable(t) && self.m(t).item != NO_ITEM || !self.item_removable(p) && self.m(p).item != NO_ITEM {
                return Some(false);
            }
            if self.m(t).item == NO_ITEM && self.m(p).item == NO_ITEM {
                return Some(false);
            }
            let a = self.m(p).item;
            let b = self.m(t).item;
            // both items are taken, then the target's new one is set (and starts: a White Herb may be used at once,
            // while the user holds nothing for Symbiosis to pass on), then the user's
            self.mm(p).item = NO_ITEM;
            self.mm(t).item = a;
            if a != NO_ITEM {
                self.mark_item_lost(p);
            }
            if b != NO_ITEM {
                self.mark_item_lost(t);
            }
            self.mm(p).vol.choice_lock = None;
            self.mm(t).vol.choice_lock = None;
            if a != NO_ITEM {
                self.item_gained(cx, t);
            }
            self.mm(p).item = b;
            if b != NO_ITEM {
                self.item_gained(cx, p);
            }
            return Some(true);
        }
        if mid == k.m_allyswitch {
            // Showdown's swapPosition: the field slots and side.pokemon's first two entries swap; queued actions
            // follow their Pokémon
            let s = p.side as usize;
            self.sides[s].active.swap(0, 1);
            self.sides[s].order.swap(0, 1);
            for i in 0..self.qlen as usize {
                let a = &mut self.queue[i];
                if a.side as usize == s && !matches!(a.kind, ActionKind::Residual) {
                    a.slot = 1 - a.slot;
                }
            }
            let np = Pos::new(s, 1 - p.slot as usize);
            cx.add(|| format!("|swap|{}|{}", self.ident(np), np.slot));
            // Showdown runs the Swap event on the ally, then the user: a waiting Healing Wish or Lunar Dance heals
            // whoever is moved into its slot
            for q in [p, np] {
                if self.sides[s].healing_wish[q.slot as usize] != 0 && self.m(q).hp > 0 {
                    self.healing_wish_swap(cx, q);
                }
            }
            return Some(true);
        }
        if mid == k.m_wish {
            let s = p.side as usize;
            if self.sides[s].wish[p.slot as usize].0 > 0 {
                return Some(false);
            }
            let hp = self.m(p).maxhp / 2;
            self.sides[s].wish[p.slot as usize] = (2, hp);
            return Some(true);
        }
        if mid == k.m_haze {
            return Some(true);
        }
        // Rest: sleep for exactly two turns (time 3), whatever status it had, then full HP
        if mid == k.m_rest {
            let old = (self.m(p).status, self.m(p).status_turns);
            {
                let mm = self.mm(p);
                mm.status = Status::None;
            }
            if !self.try_set_status(cx, p, Status::Slp, Some(p), Some(mid)) {
                let mm = self.mm(p);
                mm.status = old.0;
                mm.status_turns = old.1;
                return Some(false);
            }
            self.mm(p).status_turns = 3;
            let h = self.m(p).maxhp as u32;
            self.heal(cx, p, h);
            return Some(true);
        }
        // Defog: -1 evasion (not through a substitute), the target side's screens and hazards and the user side's
        // hazards go, and the terrain
        if mid == k.m_defog {
            let mut success = false;
            if self.m(t).vol.substitute == 0 || am.infiltrates {
                success = self.boost(cx, t, &[0, 0, 0, 0, 0, 0, -1], Some(p), Some(mid), false);
            }
            let ts = t.side as usize;
            {
                let c = &mut self.sides[ts].cond;
                c.reflect = 0;
                c.light_screen = 0;
                c.aurora_veil = 0;
                c.safeguard = 0;
                c.mist = 0;
            }
            for side in [ts, p.side as usize] {
                let c = &mut self.sides[side].cond;
                if c.spikes > 0 || c.toxic_spikes > 0 || c.stealth_rock || c.sticky_web {
                    success = true;
                }
                c.spikes = 0;
                c.toxic_spikes = 0;
                c.stealth_rock = false;
                c.sticky_web = false;
                if side == ts && ts == p.side as usize {
                    break;
                }
            }
            if self.field.terrain != Terrain::None {
                self.clear_terrain(cx);
            }
            return Some(success);
        }
        // Trick-or-Treat / Forest's Curse: the target gains a third type
        if mid == k.m_trickortreat || mid == k.m_forestscurse {
            let ty = if mid == k.m_trickortreat { Type::Ghost } else { Type::Grass };
            if self.m(t).has_type(ty) {
                return Some(false);
            }
            self.mm(t).added_type = ty;
            cx.add(|| format!("|-start|{}|typeadd|{:?}|[from] move: {}", self.ident(t), ty, dex().mv(mid).name));
            return Some(true);
        }
        // Soak: the target becomes pure Water
        // Healing Wish / Lunar Dance: onTryHit needs a Pokémon to switch in; then the slot condition
        // Baton Pass's onHit: nobody to switch in (or commanded): -fail and NOT_FAIL, a failed move all the same
        // (the next Stomping Tantrum doubles)
        if mid == k.m_batonpass && (!self.can_switch(p.side as usize) || self.m(p).vol.commanded.is_some()) {
            cx.add(|| format!("|-fail|{}", self.ident(p)));
            return Some(false);
        }
        if mid == k.m_healingwish || mid == k.m_lunardance {
            // (the move's own onTryHit runs in spreadMoveHit, where NOT_FAIL still counts as a failure)
            if !self.can_switch(p.side as usize) {
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return Some(false);
            }
            self.sides[p.side as usize].healing_wish[p.slot as usize] = if mid == k.m_lunardance { 2 } else { 1 };
            return Some(true);
        }
        if mid == k.m_transform {
            return Some(self.transform_into(cx, p, t, false));
        }
        // Stuff Cheeks' onTry: eat the held berry, then +2 Defense
        // (onTry reads the held item as it is, Magic Room or not; onHit boosts first, then eatItem(true), whose Eat
        // event is suppressed while the item is ignored: the berry goes, its effect doesn't happen)
        if mid == k.m_stuffcheeks {
            let it = self.m(p).item;
            if it == NO_ITEM || !dex().item(it).is_berry {
                return Some(false);
            }
            if !self.boost(cx, p, &[0, 2, 0, 0, 0, 0, 0], Some(p), Some(mid), false) {
                self.move_not_fail = true;
                return Some(false);
            }
            if self.item(p) == NO_ITEM {
                cx.add(|| format!("|-enditem|{}|{}|[eat]", self.ident(p), dex().item(it).name));
                self.consume_item(cx, p);
            } else {
                self.eat_item_forced(cx, p);
            }
            return Some(true);
        }
        // Conversion 2: a random type (alphabetical order) resisting or immune to the target's last move's type
        // Conversion: the user becomes the type of its first move slot's move
        if mid == k.m_conversion {
            let nt = dex().mv(self.m(p).moves[0]).typ;
            if self.m(p).has_type(nt) || nt == Type::Typeless || nt == Type::Stellar {
                return Some(false);
            }
            let mm = self.mm(p);
            mm.types = [nt, Type::Typeless];
            mm.added_type = Type::Typeless;
            mm.vol.type_changed = true;
            cx.add(|| format!("|-start|{}|typechange|{:?}", self.ident(p), nt));
            return Some(true);
        }
        if mid == k.m_conversion2 {
            let Some(at) = self.m(t).vol.last_used_type else { return Some(false) };
            const ALPHA: [Type; 18] = [
                Type::Bug, Type::Dark, Type::Dragon, Type::Electric, Type::Fairy, Type::Fighting, Type::Fire, Type::Flying,
                Type::Ghost, Type::Grass, Type::Ground, Type::Ice, Type::Normal, Type::Poison, Type::Psychic, Type::Rock,
                Type::Steel, Type::Water,
            ];
            if at == Type::Typeless || at == Type::Stellar {
                return Some(false);
            }
            let opts: Vec<Type> = ALPHA.iter().copied()
                .filter(|&ty| !self.m(p).has_type(ty) && dex().type_mod(at, ty).map_or(true, |e| e < 0))
                .collect();
            if opts.is_empty() {
                return Some(false);
            }
            let nt = opts[cx.random(opts.len() as u32) as usize];
            let mm = self.mm(p);
            mm.types = [nt, Type::Typeless];
            mm.added_type = Type::Typeless;
            cx.add(|| format!("|-start|{}|typechange|{:?}", self.ident(p), nt));
            return Some(true);
        }
        if mid == k.m_reflecttype {
            let tt = self.m(t).cur_types();
            let mut nt: Vec<Type> = tt[..2].iter().copied().filter(|&x| x != Type::Typeless).collect();
            if nt.is_empty() {
                if tt[2] != Type::Typeless {
                    nt.push(Type::Normal);
                } else {
                    return Some(false);
                }
            }
            cx.add(|| format!("|-start|{}|typechange|[from] move: Reflect Type|[of] {}", self.ident(p), self.ident(t)));
            let mm = self.mm(p);
            mm.types = [nt[0], if nt.len() > 1 { nt[1] } else { Type::Typeless }];
            mm.added_type = tt[2];
            return Some(true);
        }
        // Magic Powder: the target becomes pure Psychic (fails if it already is)
        if mid == k.m_magicpowder {
            let tm = self.m(t);
            if tm.types == [Type::Psychic, Type::Typeless] && tm.added_type == Type::Typeless {
                return Some(false);
            }
            self.mm(t).types = [Type::Psychic, Type::Typeless];
            self.mm(t).added_type = Type::Typeless;
            cx.add(|| format!("|-start|{}|typechange|Psychic", self.ident(t)));
            return Some(true);
        }
        if mid == k.m_soak {
            let tm = self.m(t);
            // (getTypes includes a Trick-or-Treat / Forest's Curse type: Water plus Ghost isn't "Water")
            if (tm.types == [Type::Water, Type::Typeless] || tm.types == [Type::Water, Type::Water]) && tm.added_type == Type::Typeless {
                return Some(false);
            }
            self.mm(t).types = [Type::Water, Type::Typeless];
            self.mm(t).added_type = Type::Typeless;
            cx.add(|| format!("|-start|{}|typechange|Water", self.ident(t)));
            return Some(true);
        }
        // Corrosive Gas: every adjacent Pokémon loses its item (Sticky Hold, Mega Stones excepted)
        if mid == k.m_corrosivegas {
            if !self.item_removable(t) || self.target_ability(t, p, mid) == k.a_stickyhold {
                return Some(false);
            }
            let it = self.take_item(t);
            cx.add(|| format!("|-enditem|{}|{}|[from] move: Corrosive Gas|[of] {}", self.ident(t), dex().item(it).name, self.ident(p)));
            return Some(true);
        }
        // Topsy-Turvy: fails (a failure: Stomping Tantrum doubles) on a target with no stat changes
        if mid == k.m_topsyturvy {
            if self.m(t).boosts.iter().all(|&b| b == 0) {
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return Some(false);
            }
            let m = self.mm(t);
            for b in m.boosts.iter_mut() {
                *b = -*b;
            }
            cx.add(|| format!("|-invertboost|{}|[from] move: Topsy-Turvy", self.ident(t)));
            return Some(true);
        }
        // Lock-On: fails while its volatile is up; else the user's moves at the target can't miss next turn
        // Electrify: fails on a Pokémon that has already moved this turn (one that just came in is fine)
        if mid == k.m_electrify {
            if self.queued_move(t).is_none() && self.m(t).active_turns > 0 {
                return Some(false);
            }
            self.mm(t).vol.electrify = true;
            cx.add(|| format!("|-singleturn|{}|move: Electrify", self.ident(t)));
            return Some(true);
        }
        if mid == k.m_lockon {
            if self.m(p).vol.lock_on.is_some() {
                return Some(false);
            }
            let ti = self.m(t).team_index;
            self.mm(p).vol.lock_on = Some((t.side, ti, 2));
            cx.add(|| format!("|-activate|{}|move: Lock-On|[of] {}", self.ident(p), self.ident(t)));
            return Some(true);
        }
        if mid == k.m_skillswap {
            let (a, b) = (self.m(p).ability, self.m(t).ability);
            if self.m(p).fainted || self.m(t).fainted || dex().ability(a).fail_skill_swap || dex().ability(b).fail_skill_swap {
                return Some(false);
            }
            // SetAbility: Ability Shield on the target, then on the user, blocks it (null: no -fail)
            for q in [t, p] {
                if self.item(q) == k.i_abilityshield {
                    cx.add(|| format!("|-block|{}|item: Ability Shield", self.ident(q)));
                    self.move_not_fail = true;
                    return Some(false);
                }
            }
            self.mm(p).ability = b;
            self.mm(t).ability = a;
            self.new_ability_state(p);
            self.new_ability_state(t);
            // battle.skillSwap: the target's new ability starts first, then the user's
            self.ability_on_start(cx, t);
            self.ability_on_start(cx, p);
            return Some(true);
        }
        if mid == k.m_doodle {
            // every active ally and the user take the target's ability (slot order), skipping one
            // that already has it or whose own ability can't be suppressed
            let b = self.m(t).ability;
            if dex().ability(b).fail_role_play {
                return Some(false);
            }
            let mut any = false;
            for slot in 0..2u8 {
                let q = Pos { side: p.side, slot };
                if !self.is_active_alive(q) {
                    continue;
                }
                let a = self.m(q).ability;
                if a == b || dex().ability(a).cant_suppress {
                    continue;
                }
                self.mm(q).ability = b;
                self.new_ability_state(q);
                self.ability_on_start(cx, q);
                any = true;
            }
            return Some(any);
        }
        if mid == k.m_entrainment || mid == k.m_roleplay {
            let a = self.m(p).ability;
            let b = self.m(t).ability;
            let (da, db) = (dex().ability(a), dex().ability(b));
            if mid == k.m_entrainment {
                if t == p || a == b || db.cant_suppress || b == k.a_truant || da.no_entrain {
                    return Some(false);
                }
            } else if a == b || db.fail_role_play || da.cant_suppress {
                return Some(false);
            }
            if mid == k.m_entrainment {
                self.mm(t).ability = a;
                self.new_ability_state(t);
                self.ability_on_start(cx, t);
            } else {
                self.mm(p).ability = b;
                self.new_ability_state(p);
                self.ability_on_start(cx, p);
            }
            return Some(true);
        }
        if mid == k.m_worryseed || mid == k.m_simplebeam {
            let to = if mid == k.m_worryseed { k.a_insomnia } else { k.a_simple };
            let b = self.m(t).ability;
            if dex().ability(b).cant_suppress || b == to || b == k.a_truant {
                return Some(false);
            }
            self.mm(t).ability = to;
            self.new_ability_state(t);
            if mid == k.m_worryseed && self.m(t).status == Status::Slp {
                self.cure_status(cx, t);
            }
            return Some(true);
        }
        if mid == k.m_coaching || mid == k.m_howl || mid == k.m_aromaticmist || mid == k.m_decorate {
            if let Some(b) = mv.boosts {
                return Some(self.boost(cx, t, &b, Some(p), Some(mid), false));
            }
        }
        if mid == k.m_afteryou || mid == k.m_quash {
            // queue.willMove(target): After You moves it to the front (order 3), Quash to after every move (201)
            let me = self.m(t).team_index;
            let n = self.qlen as usize;
            let Some(i) = self.queue[..n]
                .iter()
                .position(|a| a.kind == ActionKind::Move && a.side == t.side && a.slot == t.slot && a.mon == me)
            else {
                return Some(false);
            };
            if mid == k.m_quash {
                self.queue[i].order = 201;
                cx.add(|| format!("|-activate|{}|move: Quash", self.ident(t)));
            } else {
                let mut a = self.queue[i];
                a.order = 3;
                for j in (1..=i).rev() {
                    self.queue[j] = self.queue[j - 1];
                }
                self.queue[0] = a;
                cx.add(|| format!("|-activate|{}|move: After You", self.ident(t)));
            }
            return Some(true);
        }
        if mid == k.m_spite {
            let Some(last) = self.m(t).last_move else { return Some(false) };
            let Some(s) = self.m(t).move_slot(last) else { return Some(false) };
            let had = self.m(t).pp[s];
            if had == 0 {
                return Some(false);
            }
            let mm = self.mm(t);
            mm.pp[s] = had.saturating_sub(4);
            let n = had - mm.pp[s];
            cx.add(|| format!("|-activate|{}|move: Spite|{}|{}", self.ident(t), dex().mv(last).name, n));
            return Some(true);
        }
        if mid == k.m_revivalblessing {
            // onTryHit: a fainted Pokémon on the side; then the slot condition and the (revive) switch flag
            let s = p.side as usize;
            let n = self.sides[s].n as usize;
            if !(0..n).any(|i| self.sides[s].mons[i].fainted) {
                return Some(false);
            }
            self.sides[s].revival[p.slot as usize] = true;
            if self.m(p).vol.commanded.is_none() {
                let m = self.mm(p);
                m.switch_flag = true;
                m.switch_by_move = true;
            }
            return Some(true);
        }
        if mid == k.m_instruct {
            // onHit: the target's last move again, at once (queue.prioritizeAction: order 3, at the front)
            let tm = *self.m(t);
            let Some(last) = tm.last_move else { return Some(false) };
            let lm = dex().mv(last);
            let slot = tm.move_slot(last);
            if lm.has(flags::FAILINSTRUCT) || lm.has(flags::CHARGE) || lm.has(flags::RECHARGE)
                || tm.vol.beak_blast || tm.vol.focus_punch
                || slot.map_or(true, |s| tm.pp[s] == 0)
            {
                return Some(false);
            }
            let s = slot.unwrap() as u8;
            cx.add(|| format!("|-singleturn|{}|move: Instruct|[of] {}", self.ident(t), self.ident(p)));
            // resolveAction(...)[0] is the beforeTurnMove action for Counter / Mirror Coat: only their
            // beforeTurnCallback (the volatile) runs, never the move itself
            if last == k.m_counter {
                self.mm(t).vol.counter_chosen = true;
                return Some(true);
            }
            if last == k.m_mirrorcoat {
                self.mm(t).vol.mirror_coat_chosen = true;
                return Some(true);
            }
            let (pri, frac) = self.move_priority(t, s, cx);
            let a = Action {
                kind: ActionKind::Move,
                order: 3,
                priority: pri,
                frac_priority: frac,
                speed: self.action_speed(t),
                side: t.side,
                slot: t.slot,
                mon: tm.team_index,
                arg: s,
                target_loc: tm.last_move_loc,
                tiebreak: 0,
                mega: false,
                orig: 0xFF,
            };
            self.push_front_action(a);
            // the instructed move's sourceEffect is Instruct: a Round moved up earlier this turn isn't doubled again
            if tm.move_this_turn.is_some() {
                let v = &mut self.mm(t).vol;
                v.round_boost = false;
                v.round_ignore = false;
            }
            return Some(true);
        }
        if mid == k.m_memento {
            let r = self.boost(cx, t, &[-2, 0, -2, 0, 0, 0, 0], Some(p), Some(mid), false);
            return Some(r || true);
        }
        if mid == k.m_psychup {
            let tb = self.m(t).boosts;
            let (fe, dc, lf) = (self.m(t).vol.focus_energy, self.m(t).vol.dragon_cheer, self.m(t).vol.laser_focus > 0);
            let sm = self.mm(p);
            sm.boosts = tb;
            sm.vol.focus_energy = fe;
            sm.vol.dragon_cheer = dc;
            sm.vol.laser_focus = if lf { 2 } else { 0 };
            cx.add(|| format!("|-copyboost|{}|{}|[from] move: Psych Up", self.ident(p), self.ident(t)));
            return Some(true);
        }
        if mid == k.m_curse {
            // Champions' Curse: the type is checked on hit, after Protean or Libero may have made the user a
            // Ghost; a Ghost's Curse at its own side (itself, when onModifyMove saw no Ghost) goes at a random foe
            if self.m(p).has_type(Type::Ghost) {
                if self.m(t).vol.curse {
                    return Some(false);
                }
                let d = self.m(p).maxhp as u32 / 2;
                self.direct_damage(cx, p, d);
                let mut t = t;
                if t.side == p.side {
                    let foes: Vec<Pos> = self.foes_alive(p).filter(|&q| !self.m(q).vol.commanding).collect();
                    if foes.is_empty() {
                        // (getRandomTarget's fallback is a fainted foe: the volatile doesn't take)
                        return Some(true);
                    }
                    t = foes[cx.random(foes.len() as u32) as usize];
                }
                self.mm(t).vol.curse = true;
                cx.add(|| format!("|-start|{}|Curse", self.ident(t)));
                return Some(true);
            }
            return Some(self.boost(cx, p, &[1, 1, 0, 0, -1, 0, 0], Some(p), Some(mid), false));
        }
        if mid == k.m_tidyup {
            // every substitute and both sides' hazards go; then +1 Attack and Speed
            let mut success = false;
            for q in Battle::all_positions() {
                if self.is_active_alive(q) && self.m(q).vol.substitute > 0 {
                    self.mm(q).vol.substitute = 0;
                    cx.add(|| format!("|-end|{}|Substitute", self.ident(q)));
                    success = true;
                }
            }
            for side in [p.side as usize, 1 - p.side as usize] {
                let c = &mut self.sides[side].cond;
                if c.spikes > 0 || c.toxic_spikes > 0 || c.stealth_rock || c.sticky_web {
                    success = true;
                }
                c.spikes = 0;
                c.toxic_spikes = 0;
                c.stealth_rock = false;
                c.sticky_web = false;
            }
            if success {
                cx.add(|| format!("|-activate|{}|move: Tidy Up", self.ident(p)));
            }
            let b = self.boost(cx, p, &[1, 0, 0, 0, 1, 0, 0], Some(p), None, false);
            return Some(b || success);
        }
        if mid == k.m_shedtail {
            // onTryHit: a Pokémon to switch to, no substitute yet, more than half its HP
            let m = self.m(p);
            if !self.can_switch(p.side as usize) || m.vol.commanded.is_some() || m.vol.substitute > 0
                || (m.hp as u32) <= (m.maxhp as u32 + 1) / 2
            {
                // NOT_FAIL from the move's own onTryHit still counts as a failure (spreadMoveHit)
                cx.add(|| format!("|-fail|{}", self.ident(p)));
                return Some(false);
            }
            // the substitute (a quarter of its HP), then onHit's direct damage of half its HP
            let maxhp = m.maxhp as u32;
            self.mm(p).vol.substitute = (maxhp / 4).max(1) as u16;
            self.mm(p).vol.partial_trap = 0;
            self.mm(p).vol.ptrap_source = None;
            cx.add(|| format!("|-start|{}|Substitute|[from] move: Shed Tail", self.ident(p)));
            let mm = self.mm(p);
            mm.hp = (mm.hp as u32).saturating_sub((maxhp + 1) / 2) as u16;
            cx.add(|| format!("|-damage|{}|{}", self.ident(p), self.hp_str(p)));
            return Some(true);
        }
        None
    }

    /// The move's onAfterSubDamage (it hit a substitute): the spins, Stone Axe, Ceaseless Edge, Ice Spinner, Steel Roller.
    fn after_sub_damage(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove) {
        let k = ids();
        let alive = self.mon(p).map_or(false, |m| m.hp > 0);
        if am.id == k.m_steelroller || (am.id == k.m_icespinner && alive) {
            if self.field.terrain != Terrain::None {
                self.clear_terrain(cx);
            }
        } else if !am.sheer_force && alive && (am.id == k.m_ceaselessedge || am.id == k.m_stoneaxe) {
            let c = &mut self.sides[1 - p.side as usize].cond;
            if am.id == k.m_stoneaxe {
                c.hazard_added(0);
                c.stealth_rock = true;
            } else if c.spikes < 3 {
                c.hazard_added(1);
                c.spikes += 1;
            }
        } else if !am.sheer_force && alive && (am.id == k.m_rapidspin || am.id == k.m_mortalspin) {
            self.spin_clear(p);
        }
    }

    /// Rapid Spin / Mortal Spin: the user's Leech Seed and partial trapping end, then its side's hazards.
    fn spin_clear(&mut self, p: Pos) {
        let mm = self.mm(p);
        mm.vol.leech_seed = None;
        if mm.vol.partial_trap > 0 {
            mm.vol.partial_trap = 0;
            mm.vol.ptrap_source = None;
        }
        let c = &mut self.sides[p.side as usize].cond;
        c.spikes = 0;
        c.toxic_spikes = 0;
        c.stealth_rock = false;
        c.sticky_web = false;
    }

    /// The move's onAfterHit (after damage): Knock Off, Thief and the like.
    fn after_hit(&mut self, cx: &mut Ctx, p: Pos, t: Pos, am: &ActiveMove) {
        let k = ids();
        // Knock Off: target.takeItem() needs only the target to be active (no check on the user's HP)
        if am.id == k.m_knockoff && self.mon(t).is_some() && self.item_removable(t)
            && self.target_ability(t, p, am.id) == k.a_stickyhold && self.m(t).hp > 0
        {
            cx.add(|| format!("|-activate|{}|ability: Sticky Hold", self.ident(t)));
        } else if am.id == k.m_knockoff && self.mon(t).is_some() && self.item_removable(t) {
            let it = self.take_item(t);
            cx.add(|| format!("|-enditem|{}|{}|[from] move: Knock Off", self.ident(t), dex().item(it).name));
        }
        // Ice Spinner's onAfterHit: clears the terrain
        if am.id == k.m_icespinner && self.field.terrain != Terrain::None {
            self.clear_terrain(cx);
        }
        // Ceaseless Edge / Stone Axe's onAfterHit (not under Sheer Force): the user's foes' side, whoever was hit,
        // even a target the hit knocked out, and even when Rocky Helmet took the user with it
        if !am.sheer_force && (am.id == k.m_ceaselessedge || am.id == k.m_stoneaxe) {
            let c = &mut self.sides[1 - p.side as usize].cond;
            if am.id == k.m_stoneaxe {
                c.hazard_added(0);
                c.stealth_rock = true;
            } else if c.spikes < 3 {
                c.hazard_added(1);
                c.spikes += 1;
            }
        }
        if !self.is_active_alive(p) {
            return;
        }
        // Thief / Covet's onAfterHit: an empty-handed user takes the target's item
        if (am.id == k.m_thief || am.id == k.m_covet) && self.m(p).item == NO_ITEM && !am.gem && !self.m(p).vol.gem && self.mon(t).is_some() && t != p
            && self.item_removable(t)
            // Sticky Hold's onTakeItem lets a fainted holder's item go
            && (self.target_ability(t, p, am.id) != k.a_stickyhold || self.m(t).hp == 0)
        {
            let it = self.take_item(t);
            let mm = self.mm(p);
            mm.item = it;
            mm.item_lost = false;
            cx.add(|| format!("|-enditem|{}|{}|[silent]|[from] move: {}|[of] {}", self.ident(t), dex().item(it).name, am.data().name, self.ident(p)));
            self.item_gained(cx, p);
        }
        if (am.id == k.m_rapidspin || am.id == k.m_mortalspin) && self.is_active_alive(p) && !am.sheer_force {
            // (Mortal Spin's poison is a secondary in data)
            self.spin_clear(p);
        }
        if am.id == k.m_smackdown || am.id == k.m_thousandarrows {
            self.smack_down_start(cx, t);
        }
    }

    /// The smackdown volatile's onStart / onRestart. It only goes on a Pokémon in the air (Flying type,
    /// Levitate, Magnet Rise, Fly / Bounce) that Iron Ball, Ingrain or Gravity doesn't already ground.
    fn smack_down_start(&mut self, cx: &mut Ctx, t: Pos) {
        let k = ids();
        if self.mon(t).is_none() {
            return;
        }
        let flying = matches!(self.m(t).vol.charging, Some((c, _)) if c == k.m_fly || c == k.m_bounce);
        if self.m(t).vol.smack_down {
            // onRestart: only pulls down a Pokémon in the middle of Fly or Bounce
            if flying {
                self.mm(t).vol.charging = None;
                self.cancel_action(t);
                cx.add(|| format!("|-start|{}|Smack Down", self.ident(t)));
            }
            return;
        }
        let ab = self.ability(t);
        let m = self.m(t);
        let mut applies = m.has_type(Type::Flying) || ab == k.a_levitate || ab == k.a_eelevate;
        if self.item(t) == k.i_ironball || m.vol.ingrain || self.field.gravity > 0 {
            applies = false;
        }
        if flying {
            applies = true;
            self.mm(t).vol.charging = None;
            self.cancel_action(t);
        }
        if self.m(t).vol.magnet_rise > 0 {
            applies = true;
            self.mm(t).vol.magnet_rise = 0;
        }
        if applies {
            self.mm(t).vol.smack_down = true;
            cx.add(|| format!("|-start|{}|Smack Down", self.ident(t)));
        }
    }

    /// DamagingHit: the target's abilities and items that react to a damaging hit, and the attacker's.
    fn on_damaging_hit(&mut self, cx: &mut Ctx, p: Pos, t: Pos, am: &ActiveMove, dealt: u32, type_mod: i8, _crit: bool) {
        let k = ids();
        let contact = am.has(flags::CONTACT) && self.mon(p).is_some() && self.item(p) != k.i_protectivepads
            && !(self.item(p) == k.i_punchingglove && am.has(flags::PUNCH));
        let t_alive = self.is_active_alive(t);
        let ta = if self.mon(t).is_some() { self.ability(t) } else { NO_ABILITY };
        let ignored = self.mon(t).is_some() && self.ability_ignored(t, Some(p), Some(am.id));
        // the attacker's Poison Touch handler is collected before Wandering Spirit can swap it away
        let src_poison_touch = self.mon(p).is_some() && self.ability(p) == k.a_poisontouch;
        // frz's onDamagingHit: a damaging Fire move thaws the target
        if t_alive && self.m(t).status == Status::Frz && am.typ == Type::Fire && am.category != Category::Status {
            self.cure_status(cx, t);
        }
        // Illusion's onDamagingHit (not breakable): the disguise drops
        if self.mon(t).is_some() && ta == k.a_illusion && self.m(t).vol.illusion {
            self.mm(t).vol.illusion = false;
            cx.add(|| format!("|-end|{}|Illusion", self.ident(t)));
        }
        // abilities of the target (work even if it fainted, as Showdown runs DamagingHit on fainted targets)
        if self.mon(t).is_some() && !ignored {
            // Aftermath: a contact KO costs the attacker a quarter of its max HP (Damp anywhere stops it)
            if contact && ta == k.a_aftermath && self.m(t).hp == 0 && self.is_active_alive(p)
                && !Battle::all_positions().iter().any(|&q| self.is_active_alive(q) && self.ability(q) == k.a_damp)
            {
                let d = (self.m(p).maxhp as u32 / 4).max(1);
                self.damage(cx, p, d, Cause::Ability(t));
            }
            // Innards Out: knocked out, it deals the damage it took back to the attacker
            if ta == k.a_innardsout && self.m(t).hp == 0 && dealt > 0 && self.is_active_alive(p) {
                self.damage(cx, p, dealt + am.total_damage, Cause::Ability(t));
            }
            if contact && (ta == k.a_roughskin || ta == k.a_ironbarbs) && self.is_active_alive(p) {
                let d = (self.m(p).maxhp as u32 / 8).max(1);
                self.damage(cx, p, d, Cause::Ability(t));
            }
        }
        // Rocky Helmet (onDamagingHitOrder 2): after the order-1 abilities above, before the unordered handlers
        // (Wandering Spirit could otherwise hand the holder Klutz first)
        if self.mon(t).is_some() && contact && self.item(t) == k.i_rockyhelmet && self.is_active_alive(p) {
            let d = (self.m(p).maxhp as u32 / 6).max(1);
            self.damage(cx, p, d, Cause::Item);
        }
        if self.mon(t).is_some() && !ignored {
            // Mummy: a contact attacker's ability becomes Mummy
            if contact && ta == k.a_mummy && self.mon(p).is_some() {
                let sab = self.m(p).ability;
                if sab != k.a_mummy && !dex().ability(sab).cant_suppress {
                    cx.add(|| format!("|-activate|{}|ability: Mummy|{}|[of] {}", self.ident(t), dex().ability(sab).name, self.ident(p)));
                    let mm = self.mm(p);
                    mm.ability = k.a_mummy;
                    mm.vol.fallen = 0;
                    mm.item_lost = false;
                }
            }
            if contact && ta == k.a_flamebody && self.is_active_alive(p) && cx.chance(3, 10) {
                self.try_set_status(cx, p, Status::Brn, Some(t), None);
            }
            if contact && ta == k.a_static && self.is_active_alive(p) && cx.chance(3, 10) {
                self.try_set_status(cx, p, Status::Par, Some(t), None);
            }
            if contact && ta == k.a_poisonpoint && self.is_active_alive(p) && cx.chance(3, 10) {
                self.try_set_status(cx, p, Status::Psn, Some(t), None);
            }
            // (runStatusImmunity('powder'): Grass types, Overcoat and Safety Goggles)
            if contact && ta == k.a_effectspore && self.is_active_alive(p) && !self.m(p).has_type(Type::Grass)
                && self.ability(p) != k.a_overcoat && self.item(p) != k.i_safetygoggles
            {
                let r = cx.random(100);
                if r < 11 {
                    self.try_set_status(cx, p, Status::Slp, Some(t), None);
                } else if r < 21 {
                    self.try_set_status(cx, p, Status::Par, Some(t), None);
                } else if r < 30 {
                    self.try_set_status(cx, p, Status::Psn, Some(t), None);
                }
            }
            if ta == k.a_spicyspray && self.is_active_alive(p) && !self.future_src_inactive {
                self.try_set_status(cx, p, Status::Brn, Some(t), None);
            }
            if contact && (ta == k.a_gooey || ta == k.a_tanglinghair) && self.is_active_alive(p) {
                self.boost(cx, p, &[0, 0, 0, 0, -1, 0, 0], Some(t), None, false);
            }
            // Cute Charm: 30% to infatuate a contact attacker (attract's own gender and Oblivious checks)
            if contact && ta == k.a_cutecharm && self.is_active_alive(p) && cx.chance(3, 10) {
                self.add_target_volatile(cx, t, p, "attract", am.id, true, p);
            }
            // these four don't check the target's HP in Showdown
            if ta == k.a_cursedbody && self.is_active_alive(p) && self.m(p).vol.disable_turns == 0 && am.id != k.m_struggle
                && !dex().mv(am.id).has(flags::FUTUREMOVE) && cx.chance(3, 10)
                && ![Some(p), self.ally_alive(p)].into_iter().flatten().any(|q| {
                    // Aroma Veil is breakable: the attacker's Mold Breaker move gets past its ally's
                    self.is_active_alive(q) && self.ability(q) == k.a_aromaveil && !self.ability_ignored(q, Some(p), Some(am.id))
                })
            {
                // disable's onStart: the attacker's lastMove (the calling move for one Copycat called), not if it
                // hasn't moved or that move is out of PP
                if let Some(lm) = self.m(p).last_move {
                    if self.m(p).move_slot(lm).map_or(true, |s| self.m(p).pp[s] > 0) {
                        self.mm(p).vol.disable_turns = 4;
                        self.mm(p).vol.disable_move = lm;
                    }
                }
            }
            if ta == k.a_toxicdebris && am.category == Category::Physical {
                let s = if p.side == t.side { 1 - p.side as usize } else { p.side as usize };
                if self.sides[s].cond.toxic_spikes < 2 {
                    self.sides[s].cond.hazard_added(2);
                    self.sides[s].cond.toxic_spikes += 1;
                }
            }
            if ta == k.a_seedsower {
                self.set_terrain(cx, Terrain::Grassy, Some(t));
            }
            if ta == k.a_sandspit {
                self.set_weather(cx, Weather::Sand, Some(t));
            }
            if t_alive {
                if ta == k.a_stamina {
                    self.boost(cx, t, &[0, 1, 0, 0, 0, 0, 0], Some(t), None, false);
                }
                if ta == k.a_weakarmor && am.category == Category::Physical {
                    self.boost(cx, t, &[0, -1, 0, 0, 2, 0, 0], Some(t), None, false);
                }
                if ta == k.a_justified && am.typ == Type::Dark {
                    self.boost(cx, t, &[1, 0, 0, 0, 0, 0, 0], Some(t), None, false);
                }
                if ta == k.a_rattled && matches!(am.typ, Type::Bug | Type::Dark | Type::Ghost) {
                    self.boost(cx, t, &[0, 0, 0, 0, 1, 0, 0], Some(t), None, false);
                }
                if ta == k.a_thermalexchange && am.typ == Type::Fire {
                    self.boost(cx, t, &[1, 0, 0, 0, 0, 0, 0], Some(t), None, false);
                }
                if ta == k.a_steamengine && matches!(am.typ, Type::Fire | Type::Water) {
                    self.boost(cx, t, &[0, 0, 0, 0, 6, 0, 0], Some(t), None, false);
                }
                if ta == k.a_waterbubble && false {
                    // passive
                }
                if ta == k.a_electromorphosis {
                    self.mm(t).vol.charge = true;
                }
                if ta == k.a_watercompaction && am.typ == Type::Water {
                    self.boost(cx, t, &[0, 2, 0, 0, 0, 0, 0], Some(t), None, false);
                }
            }
            // Wandering Spirit: Showdown's battle.skillSwap(source, target). It checks the fainted flag, not HP,
            // so a knocked-out holder still swaps and its new ability starts.
            if contact && ta == k.a_wanderingspirit && self.mon(p).map_or(false, |m| !m.fainted) && !self.m(t).fainted {
                let d = dex();
                let sab = self.m(p).ability;
                let shield = if self.item(t) == k.i_abilityshield {
                    Some(t)
                } else if self.item(p) == k.i_abilityshield {
                    Some(p)
                } else {
                    None
                };
                if d.ability(sab).fail_skill_swap || d.ability(ta).fail_skill_swap {
                } else if let Some(q) = shield {
                    cx.add(|| format!("|-block|{}|item: Ability Shield", self.ident(q)));
                } else {
                    if cx.logging() {
                        let line = if t.side == p.side {
                            format!("|-activate|{}|Skill Swap|||[of] {}", self.ident(p), self.ident(t))
                        } else {
                            format!("|-activate|{}|Skill Swap|{}|{}|[of] {}", self.ident(p), d.ability(ta).name, d.ability(sab).name, self.ident(t))
                        };
                        cx.add(|| line);
                    }
                    self.mm(p).ability = ta;
                    self.mm(t).ability = sab;
                    self.new_ability_state(p);
                    self.new_ability_state(t);
                    self.ability_on_start(cx, t);
                    self.ability_on_start(cx, p);
                }
            }
        }
        // the target's items (Air Balloon pops even if the hit knocked it out)
        if self.mon(t).is_some() && self.item(t) == k.i_airballoon {
            self.take_item(t);
            cx.add(|| format!("|-enditem|{}|Air Balloon", self.ident(t)));
            self.mm(t).used_item_this_turn = true;
            self.symbiosis(cx, t);
        }
        if t_alive {
            let it = self.item(t);
            if it == k.i_weaknesspolicy && type_mod > 0 {
                self.consume_item(cx, t);
                self.boost(cx, t, &[2, 0, 2, 0, 0, 0, 0], Some(t), None, false);
            } else if it == k.i_keeberry && am.category == Category::Physical {
                self.consume_item(cx, t);
                self.boost(cx, t, &[0, 1, 0, 0, 0, 0, 0], Some(t), None, false);
            } else if it == k.i_marangaberry && am.category == Category::Special {
                self.consume_item(cx, t);
                self.boost(cx, t, &[0, 0, 0, 1, 0, 0, 0], Some(t), None, false);
            }
        }
        // the attacker's Poison Touch
        // (Shield Dust and Covert Cloak block it, though it isn't a secondary; it works from an attacker a Rocky
        // Helmet just brought to 0 HP, which hasn't fainted yet)
        if contact && self.mon(p).map_or(false, |m| !m.fainted) && src_poison_touch && t_alive
            && self.ability(t) != k.a_shielddust && self.item(t) != k.i_covertcloak && cx.chance(3, 10)
        {
            self.try_set_status(cx, t, Status::Psn, Some(p), None);
        }
        // Destiny Bond
        if self.mon(t).map_or(false, |m| m.hp == 0 && m.vol.destiny_bond) && t.side != p.side && !am.has(flags::FUTUREMOVE) {
            self.mm(t).vol.dbond_src = Some(p);
        }
    }

    /// KO effects on the attacker (Moxie, Chilling Neigh, Eelevate...), after every target's DamagingHit (a spread
    /// move's Wandering Spirit swap on another target comes first).
    fn ko_effects(&mut self, cx: &mut Ctx, p: Pos, t: Pos) {
        let k = ids();
        // KO effects on the attacker (Moxie, Chilling Neigh, Eelevate...): Showdown's onSourceAfterFaint, run as the
        // faint is resolved, when the foe side's pokemonLeft has already dropped (no boost after the last KO)
        // (boost() refuses when the user's foe side has nobody left, also after knocking out its own ally)
        let foe_left_after = || {
            let side = &self.sides[1 - p.side as usize];
            // AfterFaint runs once every Pokémon knocked out with it has fainted: none of them counts
            side.mons[..side.n as usize].iter().filter(|m| !m.fainted && m.hp > 0).count()
        };
        if self.mon(t).map_or(false, |m| m.hp == 0) && self.is_active_alive(p) && foe_left_after() > 0 {
            let mut sa = self.ability(p);
            // a Receiver whose ally goes down in the same batch (knocked out by this move) takes over its ability
            // before AfterFaint runs (Showdown runs AfterFaint once, after every faint of the batch)
            let pa = p.ally();
            if sa == k.a_receiver && self.mon(pa).map_or(false, |m| m.hp == 0 && !m.fainted) {
                let ta = self.m(pa).ability;
                if ta != NO_ABILITY && !dex().ability(ta).no_receiver {
                    sa = ta;
                }
            }
            if sa == k.a_moxie || sa == k.a_chillingneigh {
                self.boost(cx, p, &[1, 0, 0, 0, 0, 0, 0], Some(p), None, false);
            } else if sa == k.a_battlebond {
                let m = self.m(p);
                if !m.bond_triggered && m.species == k.s_greninjabond && m.transformed.is_none() {
                    self.boost(cx, p, &[1, 0, 1, 0, 1, 0, 0], Some(p), None, false);
                    cx.add(|| format!("|-activate|{}|ability: Battle Bond", self.ident(p)));
                    self.mm(p).bond_triggered = true;
                }
            } else if sa == k.a_grimneigh {
                self.boost(cx, p, &[0, 0, 1, 0, 0, 0, 0], Some(p), None, false);
            } else if sa == k.a_beastboost || sa == k.a_eelevate {
                let m = self.m(p);
                let mut best = ATK;
                for s in [DEF, SPA, SPD, SPE] {
                    if m.stats[s] > m.stats[best] {
                        best = s;
                    }
                }
                let mut b = [0i8; 7];
                b[best - 1] = 1;
                self.boost(cx, p, &b, Some(p), None, false);
            }
        }
    }

    /// After the move, on the user: Life Orb, Shell Bell, Throat Spray.
    /// AfterMoveSecondarySelf (skipped when Sheer Force suppresses secondaries), then the user's Emergency Exit.
    fn after_move_self(&mut self, cx: &mut Ctx, p: Pos, am: &ActiveMove, t: Pos) {
        let k = ids();
        // suppressingSecondaries: the user must still have Sheer Force (Mummy may have replaced it)
        if am.sheer_force && self.mon(p).is_some() && self.ability(p) == k.a_sheerforce {
            return;
        }
        // Fell Stinger: +3 Attack when its target is down
        if am.id == k.m_fellstinger && self.mon(t).map_or(true, |m| m.hp == 0 || m.fainted) {
            self.boost(cx, p, &[3, 0, 0, 0, 0, 0, 0], Some(p), Some(am.id), false);
        }
        // Order Up (Champions): a commanded Dondozo gets +1 in the stat its Tatsugiri's forme names
        if am.id == k.m_orderup {
            if let Some(ti) = self.m(p).vol.commanded {
                let a = p.ally();
                let t = self.mon(a).filter(|m| m.team_index == ti && m.alive()).map(|m| m.species);
                if let Some(sp) = t.map(|s| dex().sp(s)).filter(|sp| sp.base_species == "tatsugiri") {
                    let b: [i8; 7] = match sp.name.as_str() {
                        "Tatsugiri-Droopy" => [0, 1, 0, 0, 0, 0, 0],
                        "Tatsugiri-Stretchy" => [0, 0, 0, 0, 1, 0, 0],
                        _ => [1, 0, 0, 0, 0, 0, 0],
                    };
                    self.boost(cx, p, &b, Some(p), Some(am.id), false);
                }
            }
        }
        let hp0 = self.m(p).hp as u32;
        let it = self.item(p);
        let fs = self.m(p).force_switch;
        if it == k.i_lifeorb {
            if am.category != Category::Status && !fs {
                let d = (self.m(p).maxhp as u32 / 10).max(1);
                self.damage(cx, p, d, Cause::Item);
            }
        } else if it == k.i_shellbell {
            if am.total_damage > 0 && !fs {
                self.heal(cx, p, (am.total_damage / 8).max(1));
            }
        } else if it == k.i_throatspray && am.has(flags::SOUND) {
            self.consume_item(cx, p);
            self.boost(cx, p, &[0, 0, 1, 0, 0, 0, 0], Some(p), None, false);
        }
        if am.category != Category::Status {
            self.emergency_exit(cx, p, hp0);
        }
    }

}

trait MaybeMoreIds {
    fn i_punchingglove_contact(&self, am: &ActiveMove) -> ItemId;
}

impl MaybeMoreIds for crate::ids::Ids {
    fn i_punchingglove_contact(&self, am: &ActiveMove) -> ItemId {
        if am.has(flags::PUNCH) {
            self.i_punchingglove
        } else {
            u16::MAX - 1
        }
    }
}

#[allow(dead_code)]
fn _unused() {
    let _ = modv(1.0);
}
