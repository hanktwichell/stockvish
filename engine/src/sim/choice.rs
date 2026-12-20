//! Player choices and their legality (Showdown's request / side.choose rules).

use crate::dex::*;
use crate::ids::ids;
use crate::state::*;

#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash)]
pub enum SlotChoice {
    /// Move slot (0..4, or 4 = Struggle), target location (Showdown's 1, 2, -1, -2; 0 = none), Mega Evolve.
    Move { slot: u8, target: i8, mega: bool },
    /// Team index to switch in.
    Switch(u8),
    Pass,
}

#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash)]
pub struct Choice {
    pub slots: [SlotChoice; 2],
}

impl Choice {
    pub const PASS: Choice = Choice { slots: [SlotChoice::Pass, SlotChoice::Pass] };
}

/// Team preview: which 4 of the 6 to bring, in order (first two lead).
#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash)]
pub struct TeamChoice(pub [u8; 4]);

impl Battle {
    /// Whether the Pokémon at `p` can choose to switch (not trapped).
    pub fn can_choose_switch(&self, p: Pos) -> bool {
        let k = ids();
        let m = self.m(p);
        // Commander's volatiles trap at priority -11, past Shed Shell and Ghost
        if m.vol.commanding || m.vol.commanded.is_some() {
            return false;
        }
        if m.has_type(Type::Ghost) || self.item(p) == k.i_shedshell {
            return true;
        }
        // (partiallytrapped's onTrapPokemon: only while its source is on the field)
        let bound = m.vol.partial_trap > 0
            && m.vol.ptrap_source.map_or(true, |(s, i)| self.sides[s as usize].mons[i as usize].active);
        let octolocked = m.vol.octolock.map_or(false, |(s, i)| self.sides[s as usize].mons[i as usize].active);
        if m.vol.trapped || bound || octolocked || m.vol.ingrain || self.field.fairy_lock > 0 {
            return false;
        }
        // Shadow Tag on an adjacent foe (unless it also has Shadow Tag)
        for q in self.foes_alive(p) {
            if self.ability(q) == k.a_shadowtag && self.ability(p) != k.a_shadowtag {
                return false;
            }
        }
        true
    }

    /// Move slots the Pokémon at `p` may choose (Showdown's disabled moves); empty → Struggle.
    pub fn usable_moves(&self, p: Pos) -> Vec<u8> {
        let k = ids();
        let d = dex();
        let m = self.m(p);
        let mut out = vec![];
        // locked into a move (Outrage, charging turn, recharge): Showdown makes the choice for you
        if let Some((mv, _, _)) = m.vol.locked_move {
            return vec![m.move_slot(mv).unwrap_or(0) as u8];
        }
        if let Some((mv, _)) = m.vol.charging {
            // one called by Copycat or another caller has no slot: Showdown's request offers the lone locked move
            return vec![m.move_slot(mv).unwrap_or(0) as u8];
        }
        if m.vol.recharge {
            return vec![4];
        }
        if m.vol.uproar > 0 {
            // the uproar goes on whichever slot is picked (one called by Copycat has none of its own)
            return vec![m.move_slot(k.m_uproar).unwrap_or(0) as u8];
        }
        let item = self.item(p);
        let foes_imprison: Vec<&Mon> = self.foes_alive(p).map(|q| self.m(q)).filter(|f| f.vol.imprison).collect();
        for i in 0..m.nmoves as usize {
            let id = m.moves[i];
            let mv = d.mv(id);
            if m.pp[i] == 0 {
                continue;
            }
            // Champions' Last Resort: disabled until every other move has been used since switching in
            if id == k.m_lastresort
                && (m.nmoves < 2 || (0..m.nmoves as usize).any(|j| j != i && m.vol.moves_used & (1 << j) == 0))
            {
                continue;
            }
            // (Champions drops Stuff Cheeks' onDisableMove: without a berry it is chosen and fails)
            if m.vol.encore_turns > 0 && i as u8 != m.vol.encore_move {
                continue;
            }
            if let Some(lock) = m.vol.choice_lock {
                // choicelock's onDisableMove ends the lock once the locked move is gone (Transform)
                if lock != id && d.item(item).is_choice && m.move_slot(lock).is_some() {
                    continue;
                }
            }
            if m.vol.disable_turns > 0 && m.vol.disable_move == id {
                continue;
            }
            if m.vol.taunt_turns > 0 && mv.is_status() {
                continue;
            }
            if item == k.i_assaultvest && mv.is_status() {
                continue;
            }
            if m.vol.throat_chop > 0 && mv.has(flags::SOUND) {
                continue;
            }
            if self.field.gravity > 0 && mv.has(flags::GRAVITY) {
                continue;
            }
            if m.vol.torment && m.last_move == Some(id) {
                continue;
            }
            if (id == k.m_fakeout || id == k.m_firstimpression) && m.move_actions > 0 {
                continue;
            }
            if mv.has(flags::CANTUSETWICE) && m.last_move == Some(id) {
                continue;
            }
            if m.vol.heal_block > 0 && mv.has(flags::HEAL) {
                continue;
            }
            if foes_imprison.iter().any(|f| f.moves[..f.nmoves as usize].contains(&id)) {
                continue;
            }
            out.push(i as u8);
        }
        if out.is_empty() {
            out.push(4);
        }
        out
    }

    /// Target locations the player may pick for a move from `p` (Showdown's validTargetLoc). Moves without a
    /// choice get 0. `allow_ally` adds ally targets for moves that can hit an ally.
    pub fn move_targets(&self, p: Pos, mv: MoveId, allow_ally: bool) -> Vec<i8> {
        let mut t = dex().mv(mv).target;
        // Showdown's request: a non-Ghost's Curse targets itself; Heal Block keeps Pollen Puff off the ally
        if mv == ids().m_curse && !self.m(p).has_type(Type::Ghost) {
            t = Target::User;
        } else if mv == ids().m_pollenpuff && self.m(p).vol.heal_block > 0 {
            t = Target::AdjacentFoe;
        }
        let ally_alive = self.ally_alive(p).is_some();
        match t {
            Target::Normal | Target::Any | Target::AdjacentFoe => {
                let mut v = vec![];
                for slot in 0..2 {
                    let q = Pos::new(p.foe_side(), slot);
                    if self.is_active_alive(q) {
                        v.push(slot as i8 + 1);
                    }
                }
                if v.is_empty() {
                    v.push(1);
                }
                if allow_ally && ally_alive && t != Target::AdjacentFoe {
                    v.push(p.loc_of(p.ally()));
                }
                v
            }
            // Showdown accepts the ally's location even when that slot is empty (the move then fails)
            Target::AdjacentAlly => vec![p.loc_of(p.ally())],
            Target::AdjacentAllyOrSelf => {
                let mut v = vec![p.loc_of(p)];
                if ally_alive {
                    v.push(p.loc_of(p.ally()));
                }
                v
            }
            _ => vec![0],
        }
    }

    /// Every legal choice for `side` at the current request. With `prune`, ally-targeting of damaging moves is
    /// left out (rarely right; the full set is what Showdown accepts).
    pub fn legal_choices(&self, side: usize, prune: bool) -> Vec<Choice> {
        let mut out = vec![];
        match self.request {
            RequestKind::Move => {
                let per_slot: [Vec<SlotChoice>; 2] = [self.slot_options(side, 0, prune), self.slot_options(side, 1, prune)];
                for a in &per_slot[0] {
                    for b in &per_slot[1] {
                        // can't switch both to the same Pokémon; only one Mega per side
                        if let (SlotChoice::Switch(x), SlotChoice::Switch(y)) = (a, b) {
                            if x == y {
                                continue;
                            }
                        }
                        if let (SlotChoice::Move { mega: true, .. }, SlotChoice::Move { mega: true, .. }) = (a, b) {
                            continue;
                        }
                        out.push(Choice { slots: [*a, *b] });
                    }
                }
            }
            RequestKind::Switch => {
                let mask = self.switch_mask[side];
                let bench: Vec<u8> = self.switchable(side).map(|i| i as u8).collect();
                let need: Vec<usize> = (0..2).filter(|s| mask & (1 << s) != 0).collect();
                // Revival Blessing's slot picks a fainted Pokémon instead
                let reviving = |slot: usize| {
                    self.sides[side].revival[slot] && self.mon(Pos::new(side, slot)).map_or(false, |m| m.alive() && m.switch_flag)
                };
                let fainted: Vec<u8> = (0..self.sides[side].n).filter(|&i| self.sides[side].mons[i as usize].fainted).collect();
                if need.iter().any(|&s| reviving(s)) {
                    let opts: Vec<Vec<SlotChoice>> = (0..2)
                        .map(|s| {
                            if mask & (1 << s) == 0 {
                                vec![SlotChoice::Pass]
                            } else if reviving(s) {
                                fainted.iter().map(|&i| SlotChoice::Switch(i)).collect()
                            } else {
                                bench.iter().map(|&i| SlotChoice::Switch(i)).collect()
                            }
                        })
                        .collect();
                    for a in &opts[0] {
                        for b in &opts[1] {
                            if let (SlotChoice::Switch(x), SlotChoice::Switch(y)) = (a, b) {
                                if x == y {
                                    continue;
                                }
                            }
                            out.push(Choice { slots: [*a, *b] });
                        }
                    }
                } else if need.is_empty() {
                    out.push(Choice::PASS);
                } else if need.len() == 1 {
                    for &b in &bench {
                        let mut c = Choice::PASS;
                        c.slots[need[0]] = SlotChoice::Switch(b);
                        out.push(c);
                    }
                } else {
                    for &x in &bench {
                        for &y in &bench {
                            if x == y {
                                continue;
                            }
                            out.push(Choice { slots: [SlotChoice::Switch(x), SlotChoice::Switch(y)] });
                        }
                    }
                    if bench.len() == 1 {
                        out.push(Choice { slots: [SlotChoice::Switch(bench[0]), SlotChoice::Pass] });
                    }
                }
                if out.is_empty() {
                    out.push(Choice::PASS);
                }
            }
            _ => out.push(Choice::PASS),
        }
        out
    }

    pub fn slot_options(&self, side: usize, slot: usize, prune: bool) -> Vec<SlotChoice> {
        let p = Pos::new(side, slot);
        if !self.is_active_alive(p) {
            return vec![SlotChoice::Pass];
        }
        let m = self.m(p);
        // Commander: a Tatsugiri inside its Dondozo only passes
        if m.vol.commanding {
            return vec![SlotChoice::Pass];
        }
        let mut v = vec![];
        let can_mega = m.can_mega.is_some() && !self.sides[side].mega_used;
        let forced = m.vol.locked_move.is_some() || m.vol.charging.is_some() || m.vol.recharge || m.vol.uproar > 0;
        for ms in self.usable_moves(p) {
            let mid = if ms == 4 { ids().m_struggle } else { m.moves[ms as usize] };
            let dm = dex().mv(mid);
            let allow_ally = !prune || dm.is_status() || ally_target_ok(mid);
            let targets = if forced { vec![0] } else { self.move_targets(p, mid, allow_ally) };
            for t in targets {
                v.push(SlotChoice::Move { slot: ms, target: t, mega: false });
                // Showdown's Struggle action carries no Mega Evolution
                if can_mega && !forced && ms != 4 {
                    v.push(SlotChoice::Move { slot: ms, target: t, mega: true });
                }
            }
        }
        if v.is_empty() {
            v.push(SlotChoice::Move { slot: 4, target: 0, mega: false });
        }
        if !forced && self.can_choose_switch(p) {
            for i in self.switchable(side) {
                v.push(SlotChoice::Switch(i as u8));
            }
        }
        v
    }

    /// Showdown choice string for a side ("move 1 2, switch 3"), as `side.choose` reads it.
    pub fn choice_string(&self, side: usize, c: &Choice) -> String {
        let mut parts = vec![];
        for slot in 0..2 {
            let p = Pos::new(side, slot);
            let s = match c.slots[slot] {
                SlotChoice::Pass => {
                    if self.request == RequestKind::Move && !self.is_active_alive(p) {
                        continue;
                    }
                    "pass".to_string()
                }
                SlotChoice::Switch(i) => format!("switch {}", self.showdown_slot_of(side, i)),
                SlotChoice::Move { slot: ms, target, mega } => {
                    // a locked move (charging, Outrage, recharge) or Struggle is the request's only move
                    let m = self.mon(p);
                    let forced = m.map_or(false, |m| m.vol.locked_move.is_some() || m.vol.charging.is_some() || m.vol.recharge || m.vol.uproar > 0);
                    if ms == 4 || forced {
                        parts.push("move 1".to_string());
                        continue;
                    }
                    let mut s = format!("move {}", ms + 1);
                    if target != 0 {
                        s += &format!(" {}", target);
                    }
                    if mega {
                        s += " mega";
                    }
                    s
                }
            };
            parts.push(s);
        }
        parts.join(", ")
    }

    /// Showdown numbers a side's Pokémon by their current place in `side.pokemon` (actives first, in field
    /// order). We keep the original order and a position map.
    pub fn showdown_slot_of(&self, side: usize, team_index: u8) -> usize {
        self.sides[side].order.iter().position(|&x| x == team_index).map(|i| i + 1).unwrap_or(team_index as usize + 1)
    }
}

/// Damaging moves worth aiming at an ally (Pollen Puff heals; Beat Up for Justified etc.).
fn ally_target_ok(mv: MoveId) -> bool {
    let k = ids();
    mv == k.m_pollenpuff || mv == k.m_beatup
}
