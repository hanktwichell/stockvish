//! Turn flow: team preview, the action queue, switching, fainting, residual effects, end of turn.

use super::choice::{Choice, SlotChoice, TeamChoice};
use super::effects::Cause;
use super::Ctx;
use crate::dex::*;
use crate::ids::ids;
use crate::state::*;
use crate::team::PokemonSet;

pub const ORDER_INSTASWITCH: u16 = 3;
pub const ORDER_BEFORE_TURN_MOVE: u16 = 5;
pub const ORDER_SWITCH: u16 = 103;
pub const ORDER_MEGA: u16 = 104;
pub const ORDER_CHARGE: u16 = 107;
pub const ORDER_MOVE: u16 = 200;
pub const ORDER_RESIDUAL: u16 = 300;

fn empty_action() -> Action {
    Action {
        kind: ActionKind::Residual,
        order: ORDER_RESIDUAL,
        priority: 0,
        frac_priority: 0,
        speed: 0,
        side: 0,
        slot: 0,
        mon: 0,
        arg: 0,
        target_loc: 0,
        tiebreak: 0,
        mega: false,
        orig: 0xFF,
    }
}

impl Battle {
    /// A battle at team preview. `teams` hold up to 6 sets each.
    pub fn new(teams: [&[PokemonSet]; 2]) -> Battle {
        let mk_side = |team: &[PokemonSet]| {
            let mut mons = [Mon::from_set(&team[0], 0); 6];
            for (i, s) in team.iter().enumerate().take(6) {
                mons[i] = Mon::from_set(s, i as u8);
            }
            Side {
                mons,
                n: team.len().min(6) as u8,
                order: [0, 1, 2, 3, 4, 5],
                active: [NONE, NONE],
                cond: SideConditions::default(),
                mega_used: false,
                wish: [(0, 0); 2],
                healing_wish: [0; 2],
                revival: [false; 2],
                future: [(0, 0, 0); 2],
                fainted_total: 0,
                fainted_last_turn: false,
                fainted_this_turn: false,
            }
        };
        Battle {
            sides: [mk_side(teams[0]), mk_side(teams[1])],
            field: Field::default(),
            turn: 0,
            queue: [empty_action(); MAX_QUEUE],
            qlen: 0,
            request: RequestKind::TeamPreview,
            switch_mask: [0, 0],
            mid_turn: false,
            winner: None,
            ended: false,
            last_move: None,
            active_move: None,
            pick: 4,
            faint_counter: 0,
            move_not_fail: false,
            move_try_ok: false,
            move_orig: 0xFF,
            move_breaker: None,
            last_breaker: None,
            run_switch_next: false,
            not_started: 0,
            called_move: false,
            sleep_clause: false,
            called_ok: None,
            sub_blocked_all: false,
            future_displaced: None,
            bouncing: false,
            pp_caller: None,
            sleep_talk_call: false,
            inherit_prankster: None,
            residual_terrain: Terrain::None,
            residual_status: [[(255, Status::None); 2]; 2],
            defer_item_update: false,
            pending_lock: None,
            future_src_inactive: false,
            struggle_sub_hit: false,
            direct_damage_on: false,
            no_after_mask: 0,
            last_am: None,
            destiny_bond_repeat: false,
            status_from_hazard: false,
            ability_order: 0,
            pending_switch_ins: [Pos::new(0, 0); 8],
            n_pending_switch_ins: 0,
        }
    }

    /// Team preview: each side brings `picks` (team indices, first two lead) and the battle starts.
    pub fn team_preview(&mut self, cx: &mut Ctx, picks: [TeamChoice; 2]) {
        self.draw_genders(cx);
        for s in 0..2 {
            let side = &mut self.sides[s];
            let old = side.mons;
            let n = (side.n as usize).min(4);
            for (j, &i) in picks[s].0.iter().take(n).enumerate() {
                side.mons[j] = old[i as usize];
                side.mons[j].team_index = j as u8;
            }
            side.n = n as u8;
            side.order = [0, 1, 2, 3, 4, 5];
        }
        self.start(cx);
    }

    /// No team preview, as in the random formats: whole teams play, the first two of each lead.
    pub fn start_whole(&mut self, cx: &mut Ctx) {
        self.draw_genders(cx);
        self.sleep_clause = true;
        self.start(cx);
    }

    fn draw_genders(&mut self, cx: &mut Ctx) {
        // Showdown's Pokemon constructor: set gender, else the species', else sample(['M', 'F'])
        for s in 0..2 {
            for i in 0..self.sides[s].n as usize {
                if !matches!(self.sides[s].mons[i].gender, 'M' | 'F' | 'N') {
                    let g = dex().sp(self.sides[s].mons[i].species).gender.chars().next();
                    self.sides[s].mons[i].gender = match g {
                        Some(c @ ('M' | 'F' | 'N')) => c,
                        _ => if cx.random(2) == 1 { 'F' } else { 'M' },
                    };
                }
            }
        }
    }

    /// Starts the battle with the first two of each side's team on the field (the team is already picked).
    pub fn start(&mut self, cx: &mut Ctx) {
        self.turn = 0;
        let mut ins = vec![];
        for s in 0..2 {
            for slot in 0..2.min(self.sides[s].n as usize) {
                self.switch_in(cx, Pos::new(s, slot), slot as u8, false);
                ins.push(Pos::new(s, slot));
            }
        }
        self.run_switch_effects(cx, &ins);
        self.resolve_faints(cx);
        // Showdown's nextTurn takes the battle from turn 0 to turn 1
        self.turn = 0;
        self.end_turn(cx);
    }

    // ------------------------------------------------------------------ choices

    /// Applies both sides' choices for the current request and runs until the next request.
    pub fn choose(&mut self, cx: &mut Ctx, choices: [Choice; 2]) {
        if self.ended {
            return;
        }
        match self.request {
            RequestKind::Move => self.start_turn(cx, choices),
            RequestKind::Switch => self.do_switch_request(cx, choices),
            RequestKind::TeamPreview => panic!("use team_preview"),
            RequestKind::None => {}
        }
    }

    fn push_action(&mut self, a: Action) {
        assert!((self.qlen as usize) < MAX_QUEUE, "action queue full");
        self.queue[self.qlen as usize] = a;
        self.qlen += 1;
    }

    /// Showdown's queue.insertChoice: the action goes among the actions it ties with, at a random place.
    pub fn insert_action(&mut self, cx: &mut Ctx, a: Action) {
        let cmp = |x: &Action, y: &Action| {
            x.order
                .cmp(&y.order)
                .then(y.priority.cmp(&x.priority))
                .then(y.frac_priority.cmp(&x.frac_priority))
                .then(y.speed.cmp(&x.speed))
        };
        let n = self.qlen as usize;
        let mut first = None;
        let mut last = None;
        for i in 0..n {
            let c = cmp(&a, &self.queue[i]);
            if c != std::cmp::Ordering::Greater && first.is_none() {
                first = Some(i);
            }
            if c == std::cmp::Ordering::Less {
                last = Some(i);
                break;
            }
        }
        let at = match first {
            None => n,
            Some(f) => {
                let l = last.unwrap_or(n);
                f + cx.random((l - f + 1) as u32) as usize
            }
        };
        assert!(n < MAX_QUEUE, "action queue full");
        for i in (at..n).rev() {
            self.queue[i + 1] = self.queue[i];
        }
        self.queue[at] = a;
        self.qlen += 1;
    }

    /// Showdown's queue.changeAction for a move (Champions Encore): the Pokémon's queued move becomes `ms`, with
    /// that move's priority, re-inserted in order.
    pub fn change_move_action(&mut self, cx: &mut Ctx, p: Pos, ms: u8) {
        let me = match self.mon(p) {
            Some(m) => m.team_index,
            None => return,
        };
        let n = self.qlen as usize;
        let Some(i) = (0..n).find(|&i| {
            let a = &self.queue[i];
            a.kind == ActionKind::Move && a.side == p.side && a.slot == p.slot && a.mon == me
        }) else {
            return;
        };
        let mut a = self.queue[i];
        for j in i + 1..n {
            self.queue[j - 1] = self.queue[j];
        }
        self.qlen -= 1;
        a.arg = ms;
        a.target_loc = 0;
        a.orig = 0xFF;
        // resolveAction adds Counter's or Mirror Coat's beforeTurnMove action, inserted at the front of what is left
        // of the queue: its beforeTurnCallback runs next
        let nm = if ms < 4 { self.m(p).moves[ms as usize] } else { 0 };
        if nm == ids().m_counter {
            self.mm(p).vol.counter_chosen = true;
        } else if nm == ids().m_mirrorcoat {
            self.mm(p).vol.mirror_coat_chosen = true;
        }
        // resolveAction gives the new choice no target: a random foe for a move that needs one (also its original
        // target, which a Stalwart user tracks)
        {
            use crate::dex::Target;
            let nm = if ms < 4 { self.m(p).moves[ms as usize] } else { 0 };
            if matches!(dex().mv(nm).target, Target::Normal | Target::Any | Target::AdjacentFoe) {
                let foes: Vec<Pos> = self.foes_alive(p).filter(|&q| !self.m(q).vol.commanding).collect();
                let t = match foes.len() {
                    0 => None,
                    1 => Some(foes[0]),
                    _ => Some(foes[cx.random(2) as usize]),
                };
                if let Some(t) = t {
                    a.target_loc = p.loc_of(t);
                    a.orig = ((t.side as u8) << 4) | self.m(t).team_index;
                }
            }
        }
        let (pri, frac) = self.move_priority(p, ms, cx);
        a.priority = pri;
        a.frac_priority = frac;
        a.speed = self.action_speed(p);
        // queue.changeAction resolves the new choice: Focus Punch and Beak Blast bring their priorityChargeMove
        // action (order 107) first, and insertChoice places the actions together where the first one sorts (the
        // move finds its place at the next re-sort)
        let mv = self.m(p).moves[ms as usize];
        if mv == ids().m_focuspunch || mv == ids().m_beakblast {
            let c = Action { kind: ActionKind::Charge, order: ORDER_CHARGE, priority: 0, frac_priority: 0, mega: false, tiebreak: 0, ..a };
            self.insert_action(cx, c);
            let n = self.qlen as usize;
            let at = (0..n).find(|&i| {
                let q = &self.queue[i];
                q.kind == ActionKind::Charge && q.side == p.side && q.slot == p.slot && q.mon == me
            }).map_or(n, |i| i + 1);
            assert!(n < MAX_QUEUE, "action queue full");
            for i in (at..n).rev() {
                self.queue[i + 1] = self.queue[i];
            }
            self.queue[at] = a;
            self.qlen += 1;
        } else {
            self.insert_action(cx, a);
        }
    }

    /// queue.prioritizeAction for a new action: it goes first.
    pub fn push_front_action(&mut self, a: Action) {
        let n = self.qlen as usize;
        assert!(n < MAX_QUEUE, "action queue full");
        for i in (0..n).rev() {
            self.queue[i + 1] = self.queue[i];
        }
        self.queue[0] = a;
        self.qlen += 1;
    }

    fn pop_front(&mut self) -> Option<Action> {
        if self.qlen == 0 {
            return None;
        }
        let a = self.queue[0];
        for i in 1..self.qlen as usize {
            self.queue[i - 1] = self.queue[i];
        }
        self.qlen -= 1;
        Some(a)
    }

    /// A battle stopped in the middle of a turn for a self-switch (U-turn, Eject Button), rebuilt from what the players
    /// see: `choices` are the moves still to come this turn (Pass for those who have acted), which the turn goes on with
    /// after the switch, then the end of the turn.
    pub fn resume_turn(&mut self, cx: &mut Ctx, choices: [Choice; 2]) {
        self.queue_choices(cx, choices);
        // (Mega Evolutions and charging messages came before any move)
        let q: Vec<Action> = self.queue[..self.qlen as usize].iter().filter(|a| matches!(a.kind, ActionKind::Move | ActionKind::Residual)).copied().collect();
        self.qlen = q.len() as u8;
        self.queue[..q.len()].copy_from_slice(&q);
    }

    fn start_turn(&mut self, cx: &mut Ctx, choices: [Choice; 2]) {
        self.queue_choices(cx, choices);
        self.update_queue_speeds();
        self.sort_queue(cx);
        // Showdown's 'beforeTurn' action runs first; the gen 8+ re-sort follows it when a move is next
        if self.qlen > 0 && self.queue[0].kind == ActionKind::Move {
            self.update_queue_speeds();
            self.sort_queue(cx);
        }
        self.run(cx);
    }

    fn queue_choices(&mut self, cx: &mut Ctx, choices: [Choice; 2]) {
        self.qlen = 0;
        // the 'gem' volatiles (duration 1) ended with the last turn's residuals
        for s in 0..2 {
            for i in 0..self.sides[s].mons.len() {
                self.sides[s].mons[i].vol.gem = false;
            }
        }
        let mut idx = 0u32;
        for s in 0..2 {
            for slot in 0..2 {
                let p = Pos::new(s, slot);
                if !self.is_active_alive(p) {
                    continue;
                }
                let mon = self.sides[s].active[slot];
                let tb = |_cx: &mut Ctx, idx: u32| idx;
                match choices[s].slots[slot] {
                    SlotChoice::Switch(t) => {
                        let tbv = tb(cx, idx);
                        self.push_action(Action {
                            kind: ActionKind::Switch,
                            order: ORDER_SWITCH,
                            priority: 0,
                            frac_priority: 0,
                            speed: 0,
                            side: s as u8,
                            slot: slot as u8,
                            mon,
                            arg: t,
                            target_loc: 0,
                            tiebreak: tbv,
                            mega: false,
                            orig: 0xFF,
                        });
                    }
                    SlotChoice::Move { slot: ms, target, mega } => {
                        // Showdown's resolveAction unshifts the extra actions: [priorityChargeMove, megaEvo,
                        // beforeTurnMove, move], and that order matters to the selection sort's swaps
                        let ms0 = {
                            let m = self.m(p);
                            if m.vol.encore_turns > 0 && ms != 4 { m.vol.encore_move } else { ms }
                        };
                        if ms0 < 4 && (self.m(p).moves[ms0 as usize] == ids().m_beakblast || self.m(p).moves[ms0 as usize] == ids().m_focuspunch) {
                            let tbv = tb(cx, idx);
                            self.push_action(Action {
                                kind: ActionKind::Charge,
                                order: ORDER_CHARGE,
                                priority: 0,
                                frac_priority: 0,
                                speed: 0,
                                side: s as u8,
                                slot: slot as u8,
                                mon,
                                arg: ms0,
                                target_loc: 0,
                                tiebreak: tbv,
                                mega: false,
                                orig: 0xFF,
                            });
                        }
                        if mega && self.m(p).can_mega.is_some() && !self.sides[s].mega_used {
                            let tbv = tb(cx, idx);
                            self.push_action(Action {
                                kind: ActionKind::Mega,
                                order: ORDER_MEGA,
                                priority: 0,
                                frac_priority: 0,
                                speed: 0,
                                side: s as u8,
                                slot: slot as u8,
                                mon,
                                arg: 0,
                                target_loc: 0,
                                tiebreak: tbv,
                                mega: true,
                                orig: 0xFF,
                            });
                        }
                        let tbv = tb(cx, idx);
                        // Encore (Champions): the encored move replaces the choice
                        let mut ms = ms;
                        let m = self.m(p);
                        if m.vol.encore_turns > 0 && ms != 4 {
                            ms = m.vol.encore_move;
                        }
                        if ms < 4 {
                            // Counter / Mirror Coat's beforeTurnCallback
                            let cm = self.m(p).moves[ms as usize];
                            if cm == ids().m_counter {
                                self.mm(p).vol.counter_chosen = true;
                            } else if cm == ids().m_mirrorcoat {
                                self.mm(p).vol.mirror_coat_chosen = true;
                            }
                        }
                        if ms < 4 && matches!(self.m(p).moves[ms as usize], x if x == ids().m_counter || x == ids().m_mirrorcoat) {
                            self.push_action(Action {
                                kind: ActionKind::BeforeTurnMove,
                                order: ORDER_BEFORE_TURN_MOVE,
                                priority: 0,
                                frac_priority: 0,
                                speed: 0,
                                side: s as u8,
                                slot: slot as u8,
                                mon,
                                arg: ms,
                                target_loc: 0,
                                tiebreak: tbv,
                                mega: false,
                                orig: 0xFF,
                            });
                        }
                        // originalTarget: the Pokémon at the target location as the action is made; a charging or
                        // locked move's location is the one it was first used at (lastMoveTargetLoc)
                        let oloc = {
                            let v = &self.m(p).vol;
                            match (v.charging, v.locked_move) {
                                (Some((_, l)), _) => l,
                                (None, Some((_, _, l))) => l,
                                _ => target,
                            }
                        };
                        self.push_action(Action {
                            kind: ActionKind::Move,
                            order: ORDER_MOVE,
                            priority: 0,
                            frac_priority: 0,
                            speed: 0,
                            side: s as u8,
                            slot: slot as u8,
                            mon,
                            arg: ms,
                            target_loc: target,
                            tiebreak: tbv,
                            mega: false,
                            orig: p
                                .from_loc(oloc)
                                .and_then(|q| self.mon(q).map(|m| (q.side << 4) | m.team_index))
                                .unwrap_or(0xFF),
                        });
                    }
                    SlotChoice::Pass => {}
                }
                idx += 1;
            }
        }
        self.push_action(Action { tiebreak: u32::MAX, ..empty_action() });
        self.mid_turn = true;
        // move priorities (with Prankster etc.) are fixed when the turn starts
        for i in 0..self.qlen as usize {
            let a = self.queue[i];
            if a.kind == ActionKind::Move {
                let (pri, frac) = self.move_priority(Pos::new(a.side as usize, a.slot as usize), a.arg, cx);
                self.queue[i].priority = pri;
                self.queue[i].frac_priority = frac;
            }
        }
    }

    /// The priority part of Showdown's getActionSpeed (ModifyPriority: Prankster, Gale Wings, Triage, Grassy
    /// Glide), recomputed whenever the queue is re-sorted.
    /// The move a move action will use: a charging or locked move (one Copycat or another caller picked has no
    /// slot of its own) replaces the chosen slot, as Showdown's chooseMove does with getLockedMove.
    pub fn action_move_id(&self, p: Pos, ms: u8) -> MoveId {
        let k = ids();
        let m = self.m(p);
        if let Some((mv, _)) = m.vol.charging {
            return mv;
        }
        if let Some((mv, _, _)) = m.vol.locked_move {
            return mv;
        }
        if ms == 4 { k.m_struggle } else { m.moves[ms as usize] }
    }

    pub fn move_base_priority(&self, p: Pos, ms: u8) -> i8 {
        let k = ids();
        let m = self.m(p);
        let id = self.action_move_id(p, ms);
        let mv = dex().mv(id);
        let mut pri = mv.priority;
        let ab = self.ability(p);
        if ab == k.a_prankster && mv.is_status() {
            pri += 1;
        }
        if ab == k.a_galewings && mv.typ == Type::Flying && m.hp == m.maxhp {
            pri += 1;
        }
        if ab == k.a_triage && mv.has(flags::HEAL) {
            pri += 3;
        }
        if id == k.m_grassyglide && self.field.terrain == Terrain::Grassy && self.is_grounded(p) {
            pri += 1;
        }
        pri
    }

    /// Priority of a move action (Showdown's getActionSpeed priority part): Prankster, Gale Wings, Grassy Glide,
    /// Triage; fractional priority from Quick Claw / Lagging Tail / Stall.
    pub fn move_priority(&self, p: Pos, ms: u8, cx: &mut Ctx) -> (i8, i8) {
        let k = ids();
        let id = self.action_move_id(p, ms);
        let mv = dex().mv(id);
        let pri = self.move_base_priority(p, ms);
        let ab = self.ability(p);
        let mut frac = 0i8;
        let it = self.item(p);
        // Showdown's FractionalPriority handlers in their order: Stall and Lagging Tail (0), Quick Draw and
        // Mycelium Might (-1), Quick Claw (-2); each sees the value so far (Quick Claw rolls only at 0 or below, and
        // wins over Stall)
        if it == k.i_laggingtail || ab == k.a_stall {
            frac = -1;
        }
        if ab == k.a_quickdraw && !mv.is_status() && cx.chance(3, 10) {
            frac = 1;
        }
        if ab == k.a_mycelium_or_myceliummight() && mv.is_status() {
            frac = -1;
        }
        if it == k.i_quickclaw && !(mv.is_status() && ab == k.a_mycelium_or_myceliummight()) && frac <= 0 && cx.chance(1, 5) {
            frac = 1;
        }
        (pri, frac)
    }

    fn update_queue_speeds(&mut self) {
        for i in 0..self.qlen as usize {
            let a = self.queue[i];
            if matches!(a.kind, ActionKind::Residual) {
                continue;
            }
            let p = Pos::new(a.side as usize, a.slot as usize);
            if self.mon(p).map_or(false, |m| m.team_index == a.mon) {
                self.queue[i].speed = self.action_speed(p);
                if a.kind == ActionKind::Move {
                    self.queue[i].priority = self.move_base_priority(p, a.arg);
                }
            }
        }
    }

    fn sort_queue(&mut self, cx: &mut Ctx) {
        let n = self.qlen as usize;
        let q = &mut self.queue[..n];
        super::speed_sort(cx, q, |a, b| {
            a.order
                .cmp(&b.order)
                .then(b.priority.cmp(&a.priority))
                .then(b.frac_priority.cmp(&a.frac_priority))
                .then(b.speed.cmp(&a.speed))
        });
    }

    // ------------------------------------------------------------------ the loop

    fn run(&mut self, cx: &mut Ctx) {
        while let Some(a) = self.pop_front() {
            if !self.run_action(cx, a) {
                // Showdown's runAction returns early for a move whose user fainted or left: no faint check, no
                // re-sort of the queue
                continue;
            }
            if self.ended {
                return;
            }
            self.run_drags(cx);
            self.resolve_faints(cx);
            if !self.ended {
                // checkWinIfNoFaints: a side emptied by a faint resolved earlier without a win check
                self.check_win(cx);
            }
            if self.ended {
                return;
            }
            // mid-turn switches (U-turn, Parting Shot, Eject Button...)
            if self.request_flagged_switches() {
                return;
            }
            // gen 8+: speeds are updated and the queue re-sorted before each move
            if self.qlen > 0 && self.queue[0].kind == ActionKind::Move {
                self.update_queue_speeds();
                self.sort_queue(cx);
            }
        }
        // the queue is empty: replacements for fainted Pokémon, then the next turn
        let mut any = false;
        for s in 0..2 {
            let mut mask = 0u8;
            let mut bench = self.switchable(s).count();
            for slot in 0..2 {
                let i = self.sides[s].active[slot];
                let needs = i == NONE || !self.sides[s].mons[i as usize].alive();
                if needs && bench > 0 && (i != NONE || slot < self.sides[s].n as usize) {
                    mask |= 1 << slot;
                    bench -= 1;
                }
            }
            self.switch_mask[s] = mask;
            any |= mask != 0;
        }
        if any {
            self.request = RequestKind::Switch;
            self.mid_turn = false;
            return;
        }
        self.end_turn(cx);
    }

    fn do_switch_request(&mut self, cx: &mut Ctx, choices: [Choice; 2]) {
        // instaswitches, fastest first (by the outgoing slot's... Showdown sorts instaswitch by speed of the
        // Pokémon coming in? It sorts by the action's pokemon, which is the outgoing one)
        let mut list: Vec<(i32, u32, Pos, u8)> = vec![];
        let mut idx = 0;
        for s in 0..2 {
            for slot in 0..2 {
                if self.switch_mask[s] & (1 << slot) == 0 {
                    continue;
                }
                if let SlotChoice::Switch(t) = choices[s].slots[slot] {
                    let p = Pos::new(s, slot);
                    let sp = if self.mon(p).is_some() { self.action_speed(p) } else { 0 };
                    list.push((sp, idx, p, t));
                    idx += 1;
                }
            }
        }
        super::speed_sort(cx, &mut list, |a, b| b.0.cmp(&a.0));
        self.switch_mask = [0, 0];
        let mut ins = vec![];
        // Revival Blessing's choices (queue order 6, after the instaswitches): the fainted Pokémon comes back
        // with half its HP; one still in a field slot (no one replaced it) switches straight back in
        let mut revives = vec![];
        list.retain(|&(_, _, p, t)| {
            let s = p.side as usize;
            let rev = self.sides[s].revival[p.slot as usize]
                && self.mon(p).map_or(false, |m| m.alive() && m.switch_flag)
                && self.sides[s].mons[t as usize].fainted;
            if rev {
                revives.push((p, t));
            }
            !rev
        });
        for &(_, _, p, t) in &list {
            if let Some(m) = self.mon(p) {
                if m.alive() {
                    // a mid-turn self-switch
                    self.mm(p).switch_flag = false;
                }
            }
            if self.sides[p.side as usize].mons[t as usize].alive() && !self.sides[p.side as usize].mons[t as usize].active {
                self.switch_in(cx, p, t, true);
                ins.push(p);
            }
        }
        for (p, t) in revives {
            let s = p.side as usize;
            self.mm(p).switch_flag = false;
            self.sides[s].revival[p.slot as usize] = false;
            // its fainting took its action out of the queue
            let me = self.sides[s].mons[t as usize].team_index;
            self.cancel_actions_of(s as u8, me);
            {
                let m = &mut self.sides[s].mons[t as usize];
                m.fainted = false;
                m.status = Status::None;
                m.status_turns = 0;
                m.hp = (m.maxhp / 2).max(1);
            }
            if let Some(q) = (0..2).find(|&q| self.sides[s].active[q] == t) {
                let qp = Pos::new(s, q);
                cx.add(|| format!("|-heal|{}|{}|[from] move: Revival Blessing", self.ident(qp), self.hp_str(qp)));
                self.sides[s].active[q] = NONE;
                self.sides[s].mons[t as usize].active = false;
                self.switch_in(cx, qp, t, true);
                ins.push(qp);
            } else {
                cx.add(|| format!("|-heal|p{}: {}|[from] move: Revival Blessing", s + 1, dex().sp(self.sides[s].mons[t as usize].species).name));
            }
        }
        // a slot that passed keeps its switch flag (U-turn beside an Emergency Exit with one Pokémon left on the
        // bench): Showdown asks for it right after the switch action, before the rest of the queue, and the
        // switch-in effects (its queued runSwitch) wait to run with the next switch-ins
        // at the end of the turn a fainted slot that passed (nobody left to send in) keeps its switch flag; once
        // an Emergency Exit's or a self-switch's Pokémon is back on the bench, Showdown asks for that slot too,
        // before the queued runSwitch
        if (self.mid_turn && self.request_flagged_switches()) || (self.qlen == 0 && self.request_fainted_refill()) {
            for &p in &ins {
                self.pending_switch_ins[self.n_pending_switch_ins as usize] = p;
                self.n_pending_switch_ins += 1;
            }
            return;
        }
        if self.n_pending_switch_ins > 0 {
            let n = std::mem::take(&mut self.n_pending_switch_ins) as usize;
            let mut all = self.pending_switch_ins[..n].to_vec();
            all.extend_from_slice(&ins);
            ins = all;
        }
        // the queued runSwitch actions run in speed order; only the first one's Pokémon can Emergency Exit on hazards
        let k = ids();
        if ins.len() > 1 && ins.iter().any(|&p| { let a = self.ability(p); a == k.a_emergencyexit || a == k.a_wimpout }) {
            if let Some(j) = (0..ins.len()).rev().max_by_key(|&j| self.action_speed(ins[j])) {
                let first = ins.remove(j);
                ins.insert(0, first);
            }
        }
        let hp0 = ins.first().map(|&p| self.m(p).hp as u32);
        if !ins.is_empty() {
            // the last instaswitch's Update, before the queued runSwitch
            self.update_before_run_switch(cx, &ins);
        }
        self.run_switch_effects(cx, &ins);
        self.resolve_faints(cx);
        if self.ended {
            return;
        }
        // runAction's tail for the first runSwitch action of the batch: Emergency Exit (only for action.pokemon)
        if let (Some(&p), Some(h)) = (ins.first(), hp0) {
            self.emergency_exit(cx, p, h);
        }
        // (also for the end-of-turn replacements: an Emergency Exit on hazards asks for a switch before the turn)
        if self.request_flagged_switches() {
            return;
        }
        self.request = RequestKind::Move;
        if self.mid_turn && self.qlen > 0 {
            self.update_queue_speeds();
            self.sort_queue(cx);
            self.run(cx);
        } else if self.mid_turn {
            self.run(cx);
        } else {
            self.run(cx);
        }
    }

    /// End of turn, after the switch actions: a switch request for each fainted active slot whose side has a
    /// Pokémon to send in again. True when a request was made.
    fn request_fainted_refill(&mut self) -> bool {
        let mut any = false;
        for s in 0..2 {
            let mut bench = self.switchable(s).count();
            for slot in 0..2 {
                let i = self.sides[s].active[slot];
                if bench > 0 && i != NONE && !self.sides[s].mons[i as usize].alive() {
                    self.switch_mask[s] |= 1 << slot;
                    bench -= 1;
                    any = true;
                }
            }
        }
        if any {
            self.request = RequestKind::Switch;
        }
        any
    }

    /// Showdown's switchFlag check at the end of runAction: a switch request for every active Pokémon whose
    /// switch flag is up (cleared where the side can't switch). True when a request was made.
    fn request_flagged_switches(&mut self) -> bool {
        let mut any = false;
        for s in 0..2 {
            let mut mask = 0u8;
            for slot in 0..2 {
                let p = Pos::new(s, slot);
                if let Some(m) = self.mon(p) {
                    if m.switch_flag {
                        if (self.can_switch(s) || self.sides[s].revival[slot]) && m.alive() {
                            mask |= 1 << slot;
                        } else {
                            self.mm(p).switch_flag = false;
                        }
                    }
                }
            }
            self.switch_mask[s] = mask;
            any |= mask != 0;
        }
        // at the end of the turn (nothing left in the queue) Showdown's checkFainted also flags the fainted
        // Pokémon, so an Emergency Exit at the residual and the faint replacements make one switch request
        if any && self.qlen == 0 {
            for s in 0..2 {
                if self.switchable(s).count() == 0 {
                    continue;
                }
                for slot in 0..2 {
                    let i = self.sides[s].active[slot];
                    if i != NONE && !self.sides[s].mons[i as usize].alive() {
                        self.switch_mask[s] |= 1 << slot;
                    }
                }
            }
        }
        if any {
            self.request = RequestKind::Switch;
            self.mid_turn = true;
        }
        any
    }

    /// Runs one action; false when it was skipped the way Showdown's `runAction` returns early.
    fn run_action(&mut self, cx: &mut Ctx, a: Action) -> bool {
        let p = Pos::new(a.side as usize, a.slot as usize);
        match a.kind {
            ActionKind::Switch => {
                // the Pokémon that chose to switch must still be there
                if self.mon(p).map_or(true, |m| m.team_index != a.mon || !m.alive()) {
                    return true;
                }
                if self.sides[p.side as usize].mons[a.arg as usize].active || !self.sides[p.side as usize].mons[a.arg as usize].alive() {
                    return true;
                }
                self.switch_in(cx, p, a.arg, true);
                let hp0 = self.m(p).hp as u32;
                // runAction's Update after the switch action, before its queued runSwitch (a Sitrus Berry is
                // eaten before Spikes hits)
                self.update_before_run_switch(cx, &[p]);
                self.run_switch_effects(cx, &[p]);
                // runAction's tail for the runSwitch action: faints, then Emergency Exit for the switcher (hazards)
                self.resolve_faints(cx);
                if !self.ended {
                    self.emergency_exit(cx, p, hp0);
                }
            }
            ActionKind::Mega => {
                if self.mon(p).map_or(true, |m| m.team_index != a.mon || !m.alive()) {
                    return true;
                }
                self.mega_evolve(cx, p);
            }
            ActionKind::BeforeTurnMove => {
                // (the Counter / Mirror Coat flag is set as the choice is read)
                if self.mon(p).map_or(true, |m| m.team_index != a.mon || !m.alive()) {
                    return false;
                }
            }
            ActionKind::Charge => {
                if self.mon(p).map_or(true, |m| m.team_index != a.mon || !m.alive()) {
                    return true;
                }
                if a.arg < 4 && self.m(p).moves[a.arg as usize] == ids().m_focuspunch {
                    self.mm(p).vol.focus_punch = true;
                    self.mm(p).vol.focus_lost = false;
                    cx.add(|| format!("|-singleturn|{}|move: Focus Punch", self.ident(p)));
                } else {
                    self.mm(p).vol.beak_blast = true;
                    cx.add(|| format!("|-singleturn|{}|move: Beak Blast", self.ident(p)));
                }
            }
            ActionKind::Move => {
                if self.mon(p).map_or(true, |m| m.team_index != a.mon || !m.alive()) {
                    return false;
                }
                self.active_move = None;
                self.move_orig = a.orig;
                self.run_move(cx, p, a.arg, a.target_loc, a.priority);
                self.move_orig = 0xFF;
                // clearActiveMove at the action's end
                if let Some(am) = self.active_move.take() {
                    self.last_move = Some(am);
                }
                // runAction's closing Update (a move stopped early, e.g. by a confusion self-hit, skips run_move's);
                // runMove's checkWin has already ended a battle with a side out of Pokémon
                if !self.ended && self.pokemon_left(0) > 0 && self.pokemon_left(1) > 0 {
                    self.update_all(cx);
                }
                // Beak Blast's heat ends once it has moved (onAfterMove; also when it couldn't: it moves last)
                if let Some(m) = self.mon_mut(p) {
                    m.vol.beak_blast = false;
                }
            }
            ActionKind::Residual => {
                let mut hp0 = [0u16; 4];
                for (j, q) in Battle::all_positions().into_iter().enumerate() {
                    hp0[j] = self.mon(q).map_or(0, |m| m.hp);
                }
                self.residual(cx);
                if !self.ended {
                    self.update_all(cx);
                    for (j, q) in Battle::all_positions().into_iter().enumerate() {
                        self.emergency_exit(cx, q, hp0[j] as u32);
                    }
                }
            }
        }
        true
    }

    /// runAction's Update when a runSwitch is next in the queue (Commander waits for the switch-in).
    fn update_before_run_switch(&mut self, cx: &mut Ctx, ins: &[Pos]) {
        self.run_switch_next = true;
        self.not_started = ins.iter().fold(0, |b, p| b | 1 << (p.side * 2 + p.slot));
        self.update_all(cx);
        self.run_switch_next = false;
        self.not_started = 0;
    }

    /// The end of runAction: Pokémon flagged by Roar, Dragon Tail or Red Card are dragged out.
    fn run_drags(&mut self, cx: &mut Ctx) {
        for p in Battle::all_positions() {
            let Some(m) = self.mon(p) else { continue };
            if !m.force_switch {
                continue;
            }
            self.mm(p).force_switch = false;
            if !self.is_active_alive(p) {
                continue;
            }
            if let Some(pick) = self.random_switchable(cx, p.side as usize) {
                self.switch_in(cx, p, pick as u8, true);
                self.run_switch_effects(cx, &[p]);
            }
        }
    }

    /// Showdown's getRandomSwitchable: a random benched Pokémon, in `side.pokemon` order.
    pub fn random_switchable(&self, cx: &mut Ctx, s: usize) -> Option<usize> {
        let sd = &self.sides[s];
        let ok = |i: u8| sd.mons[i as usize].alive() && !sd.mons[i as usize].active;
        let n = sd.order[..sd.n as usize].iter().filter(|&&i| ok(i)).count();
        if n == 0 {
            return None;
        }
        let r = cx.random(n as u32) as usize;
        sd.order[..sd.n as usize].iter().copied().filter(|&i| ok(i)).nth(r).map(|i| i as usize)
    }

    // ------------------------------------------------------------------ switching

    /// Showdown's switchIn: `t` (team index) takes field slot `p`. `effects` = whether the outgoing Pokémon's
    /// switch-out effects run (they don't for a fainted one).
    /// Showdown's setAbility makes a new abilityState (a new effectOrder).
    pub fn new_ability_state(&mut self, p: Pos) {
        self.ability_order += 1;
        let ao = self.ability_order;
        self.mm(p).ability_order = ao;
        self.mm(p).vol.protean_used = false;
        self.mm(p).vol.berry_weaken = false;
        // Unburden's onEnd removes the 'unburden' volatile
        if self.m(p).ability != ids().a_unburden {
            self.mm(p).item_lost = false;
        }
    }

    pub fn switch_in(&mut self, cx: &mut Ctx, p: Pos, t: u8, _effects: bool) {
        let k = ids();
        let s = p.side as usize;
        let old = self.sides[s].active[p.slot as usize];
        let mut passed: Option<Mon> = None;
        let mut shed_sub = 0;
        if old != NONE {
            let om = self.sides[s].mons[old as usize];
            if om.alive() && om.vol.baton_pass {
                passed = Some(om);
            }
            if om.alive() && om.vol.shed_tail {
                shed_sub = om.vol.substitute;
            }
            if om.alive() {
                // Showdown's switchIn: a Pokémon forced out (Whirlwind, Eject Button...) loses its queued actions,
                // even if it is dragged back in this turn
                self.cancel_actions_of(p.side, old);
                // SwitchOut: Regenerator, Natural Cure
                let ab = if om.vol.ability_suppressed { NO_ABILITY } else { om.ability };
                let m = &mut self.sides[s].mons[old as usize];
                if ab == k.a_regenerator {
                    m.hp = (m.hp as u32 + m.maxhp as u32 / 3).min(m.maxhp as u32) as u16;
                }
                if ab == k.a_naturalcure {
                    m.status = Status::None;
                    m.status_turns = 0;
                }
                // Zero to Hero (can't be suppressed): Palafin leaves as Palafin-Hero, for good
                if om.ability == k.a_zerotohero && om.species == k.s_palafin {
                    self.set_species(s, old as usize, k.s_palafinhero);
                    self.sides[s].mons[old as usize].base_species = k.s_palafinhero;
                    if cx.logging() {
                        let id = self.ident(p);
                        cx.add(|| format!("|detailschange|{}|Palafin-Hero", id));
                    }
                }
                // Champions: Toxic counter resets on switch (Showdown: tox stage resets on switch-in)
            }
            self.clear_volatile(s, old as usize);
            let m = &mut self.sides[s].mons[old as usize];
            m.active = false;
            // switchIn's oldActive: these turn flags go with it (Pickup can't take its used item later this turn)
            m.used_item_this_turn = false;
            m.stats_raised_this_turn = false;
            m.stats_lowered_this_turn = false;
            if m.fainted {
                m.status = Status::None;
            }
            // Showdown swaps the two in side.pokemon
            let order = &mut self.sides[s].order;
            let a = order.iter().position(|&x| x == old).unwrap();
            let b = order.iter().position(|&x| x == t).unwrap();
            order.swap(a, b);
        } else {
            let order = &mut self.sides[s].order;
            let a = p.slot as usize;
            let b = order.iter().position(|&x| x == t).unwrap();
            order.swap(a, b);
        }
        self.sides[s].active[p.slot as usize] = t;
        self.ability_order += 1;
        let ao = self.ability_order;
        let m = &mut self.sides[s].mons[t as usize];
        m.ability_order = ao;
        m.active = true;
        m.active_turns = 0;
        m.move_actions = 0;
        m.newly_switched = true;
        m.started = false;
        m.switch_flag = false;
        if m.status == Status::Tox {
            m.status_turns = 0;
        }
        if let Some(om) = passed {
            Self::copy_volatiles(m, &om);
        }
        if shed_sub > 0 {
            m.vol.substitute = shed_sub;
        }
        // Illusion's onBeforeSwitchIn: disguised as the last standing Pokémon after it in side.pokemon
        if self.sides[s].mons[t as usize].ability == ids().a_illusion {
            let sd = &self.sides[s];
            let disguise = (p.slot as usize + 1..sd.n as usize).rev().any(|i| !sd.mons[sd.order[i] as usize].fainted);
            self.sides[s].mons[t as usize].vol.illusion = disguise;
        }
        if cx.logging() {
            let line = format!("|switch|{}|{}", self.ident(p), self.hp_str(p));
            cx.add(|| line);
        }
    }

    /// Showdown's copyVolatileFrom for Baton Pass: the boosts and every volatile without `noCopy`.
    fn copy_volatiles(m: &mut Mon, from: &Mon) {
        let f = &from.vol;
        m.boosts = from.boosts;
        let v = &mut m.vol;
        v.substitute = f.substitute;
        v.confusion = f.confusion;
        v.focus_energy = f.focus_energy;
        v.leech_seed = f.leech_seed;
        v.curse = f.curse;
        v.aqua_ring = f.aqua_ring;
        v.ingrain = f.ingrain;
        v.perish = f.perish;
        v.heal_block = f.heal_block;
        v.laser_focus = f.laser_focus;
        v.dragon_cheer = f.dragon_cheer;
        v.partial_trap = f.partial_trap;
        v.trap_source = f.trap_source;
        v.ptrap_source = f.ptrap_source;
        v.ptrap_big = f.ptrap_big;
        v.charge = f.charge;
        v.throat_chop = f.throat_chop;
        v.tar_shot = f.tar_shot;
        v.stall_counter = f.stall_counter;
        v.stall_active = f.stall_active;
        v.octolock = f.octolock;
        v.magnet_rise = f.magnet_rise;
        v.no_retreat = f.no_retreat;
        v.taunt_turns = f.taunt_turns;
        // gastroacid's onCopy drops it for an ability that can't be suppressed
        v.ability_suppressed = f.ability_suppressed && !dex().ability(m.ability).cant_suppress;
        // powertrick's onCopy swaps the receiver's own stored Attack and Defense
        if f.power_trick {
            m.vol.power_trick = true;
            m.vol.stats_changed = true;
            m.stats.swap(crate::dex::ATK, crate::dex::DEF);
        }
    }

    /// Clears what leaves with a Pokémon (Showdown's clearVolatile).
    pub fn clear_volatile(&mut self, s: usize, i: usize) {
        // battle-only formes go back to the permanent species (Showdown's setSpecies(baseSpecies))
        if self.sides[s].mons[i].species == ids().s_aegislashblade {
            self.set_species(s, i, ids().s_aegislash);
        }
        if self.sides[s].mons[i].species == ids().s_morpekohangry {
            self.set_species(s, i, ids().s_morpeko);
        }
        if [ids().s_castformsunny, ids().s_castformrainy, ids().s_castformsnowy].contains(&self.sides[s].mons[i].species) {
            self.set_species(s, i, ids().s_castform);
        }
        if let Some(pt) = self.sides[s].mons[i].transformed.take() {
            let m = &mut self.sides[s].mons[i];
            m.moves = pt.moves;
            m.pp = pt.pp;
            m.nmoves = pt.nmoves;
            self.set_species(s, i, pt.species);
        } else if self.sides[s].mons[i].vol.stats_changed {
            let sp = self.sides[s].mons[i].species;
            self.set_species(s, i, sp);
        }
        let m = &mut self.sides[s].mons[i];
        m.boosts = [0; 7];
        m.vol = Volatiles::default();
        m.ability = m.base_ability;
        m.types = dex().sp(m.species).types;
        m.added_type = Type::Typeless;
        m.last_move = None;
        m.move_this_turn = None;
        m.move_last_turn_failed = false;
        m.move_this_turn_failed = false;
        m.move_last_turn_ok = false;
        m.move_this_turn_ok = false;
        m.times_attacked = 0;
        m.hurt_this_turn = false;
        m.hurt_by = 0;
        m.newly_switched = true;
        m.switch_flag = false;
        m.force_switch = false;
        // the unburden volatile ends on switching out
        m.item_lost = false;
        // leech seed / traps sourced from this Pokémon end
        for side in 0..2 {
            for j in 0..self.sides[side].n as usize {
                let o = &mut self.sides[side].mons[j];
                if o.vol.trap_source == Some((s as u8, i as u8)) {
                    // a linked 'trapped' (Mean Look, Block) goes with its source; a partial trap stays until the
                    // residual ends it silently (another Sand Tomb can't bind it again meanwhile)
                    o.vol.trapped = false;
                    o.vol.trap_source = None;
                }
                // Attract's onUpdate: its source left
                if o.vol.attract == Some((s as u8, i as u8)) {
                    o.vol.attract = None;
                }
            }
        }
    }

    /// Showdown's runSwitch for a batch of switch-ins: the SwitchIn field event. Every switcher's handlers (entry
    /// hazards, its ability's onStart, its item's onStart) are sorted by priority, then by the Pokémon's place in a
    /// speed order fixed beforehand (ties shuffled once), then hazards before abilities before items.
    pub fn run_switch_effects(&mut self, cx: &mut Ctx, ins: &[Pos]) {
        if ins.is_empty() {
            return;
        }
        let k = ids();
        // Showdown: speedSort(getAllActive()), Trick Room reversing it
        let mut all: Vec<(i32, Pos)> = Battle::all_positions()
            .into_iter()
            .filter(|&p| self.is_active_alive(p))
            .map(|p| (self.action_speed(p), p))
            .collect();
        super::speed_sort(cx, &mut all, |a, b| b.0.cmp(&a.0));
        // (priority, speed rank, subOrder, pos)
        let mut hs: Vec<(i8, usize, u8, Pos)> = vec![];
        for &p in ins {
            if !self.is_active_alive(p) {
                continue;
            }
            let rank = all.iter().position(|x| x.1 == p).unwrap_or(9);
            if self.sides[p.side as usize].healing_wish[p.slot as usize] != 0 {
                hs.push((0, rank, 3, p));
            }
            hs.push((0, rank, 4, p));
            let ab = self.ability(p);
            let apri: i8 = if ab == k.a_unnerve || ab == k.a_klutz {
                1
            } else if ab == k.a_hospitality || ab == k.a_protosynthesis || ab == k.a_quarkdrive || ab == k.a_costar || ab == k.a_flowergift || ab == k.a_iceface || ab == k.a_forecast {
                -2
            } else if ab == k.a_mimicry || ab == k.a_schooling || ab == k.a_shieldsdown {
                -1
            } else {
                0
            };
            hs.push((apri, rank, 7, p));
            let it = self.item(p);
            // the Metronome item's Start adds its volatile; with the item ignored (Magic Room, Klutz) it never comes
            if it != k.i_metronome && self.m(p).item == k.i_metronome {
                self.mm(p).vol.metro_off = 1;
            }
            let ipri: i8 = if it == k.i_boosterenergy {
                -2
            } else if it == k.i_electricseed || it == k.i_grassyseed || it == k.i_mistyseed || it == k.i_psychicseed || it == k.i_roomservice {
                -1
            } else {
                0
            };
            hs.push((ipri, rank, 8, p));
        }
        // White Herb's onAnySwitchIn (priority -2), once per holder on the field
        for &(_, q) in &all {
            if self.item(q) == k.i_whiteherb {
                let rank = all.iter().position(|x| x.1 == q).unwrap_or(9);
                hs.push((-2, rank, 9, q));
            }
        }
        // Commander's onAnySwitchIn (priority -2), once per holder on the field (an ability: subOrder 7)
        for &(_, q) in &all {
            if self.ability(q) == k.a_commander {
                let rank = all.iter().position(|x| x.1 == q).unwrap_or(9);
                hs.push((-2, rank, 10, q));
            }
        }
        // Mirror Herb's onAnySwitchIn (priority -3)
        for &(_, q) in &all {
            if self.item(q) == k.i_mirrorherb || self.ability(q) == k.a_opportunist {
                let rank = all.iter().position(|x| x.1 == q).unwrap_or(9);
                hs.push((-3, rank, 11, q));
            }
        }
        let so = |x: u8| if x == 10 { 7 } else if x == 11 { 9 } else { x };
        hs.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.cmp(&b.1)).then(so(a.2).cmp(&so(b.2))));
        for &(_, _, sub, p) in &hs {
            if !self.is_active_alive(p) {
                continue;
            }
            match sub {
                4 => self.entry_hazards(cx, p),
                3 => self.healing_wish_swap(cx, p),
                7 if self.ability(p) == k.a_imposter => {
                    // Imposter's onSwitchIn: the foe across
                    let t = Pos::new(p.foe_side(), 1 - p.slot as usize);
                    self.transform_into(cx, p, t, true);
                }
                7 => self.ability_on_start(cx, p),
                9 => self.white_herb(cx, p),
                11 => self.mirror_herb(cx, p),
                10 => self.commander_update(cx, p),
                _ => {
                    self.item_on_start(cx, p);
                    self.mm(p).started = true;
                }
            }
            self.resolve_faints(cx);
            if self.ended {
                return;
            }
        }
        self.update_all(cx);
    }

    /// Healing Wish / Lunar Dance's onSwap: heals the Pokémon coming in, if it needs it; otherwise the wish waits.
    pub(crate) fn healing_wish_swap(&mut self, cx: &mut Ctx, p: Pos) {
        let (s, sl) = (p.side as usize, p.slot as usize);
        let kind = self.sides[s].healing_wish[sl];
        let m = self.m(p);
        let d = dex();
        let pp_low = (0..m.nmoves as usize).any(|j| m.pp[j] < crate::dex::max_pp(d.mv(m.moves[j])));
        if m.hp < m.maxhp || m.status != Status::None || (kind == 2 && pp_low) {
            let mm = self.mm(p);
            mm.hp = mm.maxhp;
            mm.status = Status::None;
            mm.status_turns = 0;
            if kind == 2 {
                for j in 0..mm.nmoves as usize {
                    mm.pp[j] = crate::dex::max_pp(d.mv(mm.moves[j]));
                }
            }
            self.sides[s].healing_wish[sl] = 0;
            let from = if kind == 2 { "Lunar Dance" } else { "Healing Wish" };
            cx.add(|| format!("|-heal|{}|{}|[from] move: {}", self.ident(p), self.hp_str(p), from));
        }
    }

    fn entry_hazards(&mut self, cx: &mut Ctx, p: Pos) {
        if !self.is_active_alive(p) {
            return;
        }
        let c = self.sides[p.side as usize].cond;
        // in the order they were set
        let mut order = [0usize, 1, 2, 3];
        order.sort_by_key(|&i| c.hz_order[i]);
        for i in order {
            if c.has_hazard(i) {
                self.entry_hazard(cx, p, i, c);
            }
        }
    }

    fn entry_hazard(&mut self, cx: &mut Ctx, p: Pos, i: usize, c: crate::state::SideConditions) {
        let k = ids();
        let boots = self.item(p) == k.i_heavydutyboots;
        if i == 0 && self.is_active_alive(p) && !boots {
            let e = self.type_mod(Type::Rock, p).unwrap_or(0);
            let maxhp = self.m(p).maxhp as u32;
            let dmg = (maxhp * (1u32 << (e + 3).max(0) as u32) / 64).max(1);
            self.damage(cx, p, dmg, Cause::Other);
        }
        if i == 1 && self.is_grounded(p) && !boots && self.is_active_alive(p) {
            let maxhp = self.m(p).maxhp as u32;
            let n = [0, 3, 4, 6][c.spikes.min(3) as usize];
            self.damage(cx, p, n * maxhp / 24, Cause::Other);
        }
        if i == 2 && self.is_grounded(p) && self.is_active_alive(p) {
            let m = self.m(p);
            if m.has_type(Type::Poison) {
                self.sides[p.side as usize].cond.toxic_spikes = 0;
            } else if !m.has_type(Type::Steel) && !boots {
                let st = if c.toxic_spikes >= 2 { Status::Tox } else { Status::Psn };
                let q = Pos::new(p.foe_side(), 0);
                let src = if self.mon(q).is_some() { Some(q) } else { None };
                self.status_from_hazard = true;
                // the switch-in's handlers all run before the next Update: a Pecha Berry waits (Spikes may knock its
                // holder out first); Lum Berry, eaten on AfterSetStatus, doesn't
                let d = std::mem::replace(&mut self.defer_item_update, true);
                self.try_set_status(cx, p, st, src, None);
                self.defer_item_update = d;
                self.status_from_hazard = false;
            }
        }
        if i == 3 && self.is_grounded(p) && !boots && self.is_active_alive(p) {
            let q = Pos::new(p.foe_side(), 0);
            let src = if self.mon(q).is_some() { Some(q) } else { None };
            self.boost_ex(cx, p, &[0, 0, 0, 0, -1, 0, 0], src, super::effects::BoostEffect::Other, false);
        }
    }

    /// Abilities that act when a Pokémon enters (or Mega Evolves).
    pub fn ability_on_start(&mut self, cx: &mut Ctx, p: Pos) {
        let k = ids();
        let ab = self.ability(p);
        if ab == NO_ABILITY {
            return;
        }
        if ab == k.a_slowstart {
            cx.add(|| format!("|-start|{}|ability: Slow Start", self.ident(p)));
            self.mm(p).vol.slow_start = 5;
        }
        if ab == k.a_supremeoverlord {
            // side.totalFainted: every faint so far (counts the ally that just fainted, for Receiver)
            let fallen = self.sides[p.side as usize].fainted_total.min(5);
            if fallen > 0 {
                cx.add(|| format!("|-activate|{}|ability: Supreme Overlord", self.ident(p)));
                self.mm(p).vol.fallen = fallen;
            }
        }
        if ab == k.a_mimicry {
            self.mimicry(cx, p);
        }
        if ab == k.a_costar {
            let a = Pos::new(p.side as usize, 1 - p.slot as usize);
            if self.is_active_alive(a) {
                let tb = self.m(a).boosts;
                let (fe, dc, lf) = (self.m(a).vol.focus_energy, self.m(a).vol.dragon_cheer, self.m(a).vol.laser_focus > 0);
                let sm = self.mm(p);
                sm.boosts = tb;
                sm.vol.focus_energy = fe;
                sm.vol.dragon_cheer = dc;
                sm.vol.laser_focus = if lf { 2 } else { 0 };
                cx.add(|| format!("|-copyboost|{}|{}|[from] ability: Costar", self.ident(p), self.ident(a)));
            }
        }
        if ab == k.a_screencleaner {
            let mut any = false;
            for s in [p.side as usize, p.foe_side()] {
                let c = &mut self.sides[s].cond;
                any |= c.reflect > 0 || c.light_screen > 0 || c.aurora_veil > 0;
                c.reflect = 0;
                c.light_screen = 0;
                c.aurora_veil = 0;
            }
            if any {
                cx.add(|| format!("|-activate|{}|ability: Screen Cleaner", self.ident(p)));
            }
        }
        if ab == k.a_curiousmedicine {
            let a = p.ally();
            if self.is_active_alive(a) {
                self.mm(a).boosts = [0; 7];
                cx.add(|| format!("|-clearboost|{}|[from] ability: Curious Medicine", self.ident(a)));
            }
        }
        if ab == k.a_intimidate {
            cx.add(|| format!("|-ability|{}|Intimidate|boost", self.ident(p)));
            let foes: Vec<Pos> = self.foes_alive(p).collect();
            for q in foes {
                if !self.is_active_alive(q) {
                    continue;
                }
                if self.m(q).vol.substitute > 0 {
                    cx.add(|| format!("|-immune|{}", self.ident(q)));
                    continue;
                }
                self.boost_ex(cx, q, &[-1, 0, 0, 0, 0, 0, 0], Some(p), super::effects::BoostEffect::Intimidate, true);
            }
        } else if ab == k.a_forecast {
            self.forecast(cx, p);
        } else if ab == k.a_supersweetsyrup {
            if !self.m(p).syrup_triggered {
                self.mm(p).syrup_triggered = true;
                cx.add(|| format!("|-ability|{}|Supersweet Syrup", self.ident(p)));
                let foes: Vec<Pos> = self.foes_alive(p).collect();
                for q in foes {
                    if !self.is_active_alive(q) {
                        continue;
                    }
                    if self.m(q).vol.substitute > 0 {
                        cx.add(|| format!("|-immune|{}", self.ident(q)));
                        continue;
                    }
                    self.boost(cx, q, &[0, 0, 0, 0, 0, 0, -1], Some(p), None, true);
                }
            }
        } else if ab == k.a_commander {
            self.commander_update(cx, p);
        } else if ab == k.a_drought {
            self.set_weather(cx, Weather::Sun, Some(p));
        } else if ab == k.a_drizzle {
            self.set_weather(cx, Weather::Rain, Some(p));
        } else if ab == k.a_sandstream {
            self.set_weather(cx, Weather::Sand, Some(p));
        } else if ab == k.a_snowwarning {
            self.set_weather(cx, Weather::Snow, Some(p));
        } else if ab == k.a_megasol {
            // Mega Sol: the user's moves act as in sun; no field weather
        } else if ab == k.a_grassysurge {
            self.set_terrain(cx, Terrain::Grassy, Some(p));
        } else if ab == k.a_psychicsurge {
            self.set_terrain(cx, Terrain::Psychic, Some(p));
        } else if ab == k.a_electricsurge {
            self.set_terrain(cx, Terrain::Electric, Some(p));
        } else if ab == k.a_mistysurge {
            self.set_terrain(cx, Terrain::Misty, Some(p));
        } else if ab == k.a_hospitality {
            if let Some(a) = self.ally_alive(p) {
                let mx = self.m(a).maxhp as u32;
                self.heal(cx, a, mx / 4);
            }
        } else if ab == k.a_specialorder {
            self.boost(cx, p, &[0, 0, 1, 0, 0, 0, 0], Some(p), None, false);
        } else if ab == k.a_trace {
            // onStart: seek (not with an Ability Shield), then its Update right away
            if self.item(p) != k.i_abilityshield {
                self.mm(p).vol.trace_seek = true;
                self.trace_update(cx, p);
            }
        } else if ab == k.a_download {
            let (mut def, mut spd) = (0u32, 0u32);
            for q in self.foes_alive(p).collect::<Vec<_>>() {
                let m = self.m(q);
                // getStat(stat, false, true): under Wonder Room the stored stat with the other stat's boosts
                let wr = self.field.wonder_room > 0;
                let (bd, bs) = if wr { (m.boosts[B_SPD], m.boosts[B_DEF]) } else { (m.boosts[B_DEF], m.boosts[B_SPD]) };
                def += Battle::boost_mult(m.stats[DEF] as u32, bd);
                spd += Battle::boost_mult(m.stats[SPD] as u32, bs);
            }
            if def > 0 || spd > 0 {
                if spd <= def {
                    self.boost(cx, p, &[0, 0, 1, 0, 0, 0, 0], Some(p), None, false);
                } else {
                    self.boost(cx, p, &[1, 0, 0, 0, 0, 0, 0], Some(p), None, false);
                }
            }
        } else if ab == k.a_pressure || ab == k.a_moldbreaker || ab == k.a_unnerve {
            // announcements only
        }
    }

    /// Trace's onUpdate: copies a random adjacent foe's ability among those it can take.
    pub fn trace_update(&mut self, cx: &mut Ctx, p: Pos) {
        if !self.is_active_alive(p) || !self.m(p).vol.trace_seek || self.ability(p) != ids().a_trace {
            return;
        }
        let foes: Vec<Pos> = self
            .foes_alive(p)
            .filter(|&q| {
                let qa = self.m(q).ability;
                qa != NO_ABILITY && !dex().ability(qa).no_trace
            })
            .collect();
        if foes.is_empty() {
            return;
        }
        let q = foes[if foes.len() > 1 { cx.random(foes.len() as u32) as usize } else { 0 }];
        let qa = self.m(q).ability;
        self.mm(p).vol.trace_seek = false;
        self.mm(p).ability = qa;
        self.new_ability_state(p);
        cx.add(|| format!("|-ability|{}|{}|[from] ability: Trace|[of] {}", self.ident(p), dex().ability(qa).name, self.ident(q)));
        self.ability_on_start(cx, p);
    }

    /// An item's onStart as a SwitchIn handler. White Herb has onAnySwitchIn, so getCallback doesn't use its onStart
    /// for its own switch-in: its check waits for the onAnySwitchIn at priority -2 (after every Intimidate).
    fn item_on_start(&mut self, cx: &mut Ctx, p: Pos) {
        self.terrain_seed(cx, p);
    }

    /// Terrain seeds: +1 Def or SpD when their terrain is up.
    pub fn terrain_seed(&mut self, cx: &mut Ctx, p: Pos) {
        let k = ids();
        if !self.is_active_alive(p) {
            return;
        }
        let it = self.item(p);
        let boost = match self.field.terrain {
            Terrain::Grassy if it == k.i_grassyseed => Some(B_DEF),
            Terrain::Electric if it == k.i_electricseed => Some(B_DEF),
            Terrain::Psychic if it == k.i_psychicseed => Some(B_SPD),
            Terrain::Misty if it == k.i_mistyseed => Some(B_SPD),
            _ => None,
        };
        if let Some(b) = boost {
            let mut bs = [0i8; 7];
            bs[b] = 1;
            // useItem: the seed is used up first, whether or not the boost can happen (already at +6)
            cx.add(|| format!("|-enditem|{}|{}", self.ident(p), dex().item(it).name));
            self.consume_item(cx, p);
            self.boost(cx, p, &bs, Some(p), None, false);
        }
    }

    pub fn set_weather(&mut self, cx: &mut Ctx, w: Weather, src: Option<Pos>) -> bool {
        let k = ids();
        if self.field.weather == w {
            return false;
        }
        let mut turns = 5;
        if let Some(s) = src {
            let it = self.item(s);
            if (w == Weather::Sun && it == k.i_heatrock)
                || (w == Weather::Rain && it == k.i_damprock)
                || (w == Weather::Sand && it == k.i_smoothrock)
                || (w == Weather::Snow && it == k.i_icyrock)
            {
                turns = 8;
            }
        }
        self.field.weather = w;
        self.field.weather_turns = turns;
        cx.add(|| format!("|-weather|{}", w.id()));
        self.forecast_all(cx);
        true
    }

    /// Forecast's WeatherChange: Castform takes the forme of the weather it feels.
    pub fn forecast(&mut self, cx: &mut Ctx, p: Pos) {
        let k = ids();
        if !self.is_active_alive(p) || self.ability(p) != k.a_forecast || self.m(p).transformed.is_some() {
            return;
        }
        let sp = self.m(p).species;
        if dex().sp(sp).base_species != "castform" {
            return;
        }
        let want = match self.weather_for(p) {
            Weather::Sun => k.s_castformsunny,
            Weather::Rain => k.s_castformrainy,
            Weather::Snow => k.s_castformsnowy,
            _ => k.s_castform,
        };
        if want != sp {
            let (s, i) = (p.side as usize, self.sides[p.side as usize].active[p.slot as usize] as usize);
            self.set_species(s, i, want);
            cx.add(|| format!("|-formechange|{}|{}|[msg]|[from] ability: Forecast", self.ident(p), dex().sp(want).name));
        }
    }

    pub fn forecast_all(&mut self, cx: &mut Ctx) {
        for p in Battle::all_positions() {
            self.forecast(cx, p);
        }
    }

    pub fn set_terrain(&mut self, cx: &mut Ctx, t: Terrain, src: Option<Pos>) -> bool {
        let k = ids();
        if self.field.terrain == t {
            return false;
        }
        let mut turns = 5;
        if let Some(s) = src {
            if self.item(s) == k.i_terrainextender {
                turns = 8;
            }
        }
        self.field.terrain = t;
        self.field.terrain_turns = turns;
        cx.add(|| format!("|-fieldstart|{}", t.id()));
        // seeds react to the change, fastest first
        let mut ps: Vec<(u32, Pos)> = self.active_alive().map(|p| (self.speed(p), p)).collect();
        ps.sort_by(|a, b| b.0.cmp(&a.0));
        for (_, p) in ps {
            self.mimicry(cx, p);
            self.terrain_seed(cx, p);
        }
        true
    }

    /// Ends the terrain early (Steel Roller, Ice Spinner, Defog) or at its last turn; Mimicry reacts.
    pub fn clear_terrain(&mut self, cx: &mut Ctx) {
        self.field.terrain = Terrain::None;
        self.field.terrain_turns = 0;
        cx.add(|| "|-fieldend|terrain".to_string());
        let mut ps: Vec<(u32, Pos)> = self.active_alive().map(|p| (self.speed(p), p)).collect();
        ps.sort_by(|a, b| b.0.cmp(&a.0));
        for (_, p) in ps {
            self.mimicry(cx, p);
        }
    }

    /// Mimicry's onTerrainChange: the terrain's type, or the species' own types with no terrain.
    pub fn mimicry(&mut self, cx: &mut Ctx, p: Pos) {
        if !self.is_active_alive(p) || self.ability(p) != ids().a_mimicry {
            return;
        }
        let d = dex();
        let m = self.m(p);
        let want = match self.field.terrain {
            Terrain::Electric => [Type::Electric, Type::Typeless],
            Terrain::Grassy => [Type::Grass, Type::Typeless],
            Terrain::Misty => [Type::Fairy, Type::Typeless],
            Terrain::Psychic => [Type::Psychic, Type::Typeless],
            Terrain::None => d.sp(if m.transformed.is_some() { m.base_species } else { m.species }).types,
        };
        let cur = m.cur_types();
        let norm = |t: [Type; 2]| if t[1] == t[0] { [t[0], Type::Typeless] } else { t };
        if norm([cur[0], cur[1]]) == norm(want) && cur[2] == Type::Typeless {
            return;
        }
        let transformed = m.transformed.is_some();
        let mm = self.mm(p);
        mm.types = want;
        mm.added_type = Type::Typeless;
        if self.field.terrain != Terrain::None || transformed {
            let names = if want[1] == Type::Typeless || want[1] == want[0] { want[0].name().to_string() } else { format!("{}/{}", want[0].name(), want[1].name()) };
            cx.add(|| format!("|-start|{}|typechange|{}|[from] ability: Mimicry", self.ident(p), names));
        } else {
            cx.add(|| format!("|-activate|{}|ability: Mimicry", self.ident(p)));
            cx.add(|| format!("|-end|{}|typechange|[silent]", self.ident(p)));
        }
    }

    /// Showdown's setSpecies: species, types, weight and stats other than HP (a non-permanent forme change).
    pub fn set_species(&mut self, s: usize, i: usize, forme: SpeciesId) {
        let d = dex();
        let sp = d.sp(forme);
        let m = &mut self.sides[s].mons[i];
        m.species = forme;
        m.types = sp.types;
        m.added_type = Type::Typeless;
        let nature = &d.natures[m.nature as usize];
        let st = crate::team::calc_stats_at(sp, &m.sp, nature, m.level);
        m.stats = [m.stats[HP], st[ATK], st[DEF], st[SPA], st[SPD], st[SPE]];
        m.weight_hg = sp.weight_hg;
    }

    /// Showdown's transformInto.
    pub fn transform_into(&mut self, cx: &mut Ctx, p: Pos, t: Pos, imposter: bool) -> bool {
        if !self.is_active_alive(p) || !self.is_active_alive(t) || p == t {
            return false;
        }
        let tm = *self.m(t);
        if tm.vol.substitute > 0 || tm.transformed.is_some() || self.m(p).transformed.is_some() {
            return false;
        }
        // neither may be disguised by Illusion
        let disguised = |b: &Battle, q: Pos| b.m(q).vol.illusion && b.ability(q) == ids().a_illusion;
        if disguised(self, p) || disguised(self, t) {
            return false;
        }
        let d = dex();
        let (s, i) = (p.side as usize, self.sides[p.side as usize].active[p.slot as usize] as usize);
        {
            let m = &mut self.sides[s].mons[i];
            m.transformed = Some(PreTransform { species: m.species, moves: m.moves, pp: m.pp, nmoves: m.nmoves, weight_hg: m.weight_hg });
            m.species = tm.species;
            m.weight_hg = tm.weight_hg;
            m.types = tm.types;
            m.added_type = tm.added_type;
            for st in 1..6 {
                m.stats[st] = tm.stats[st];
            }
            m.times_attacked = tm.times_attacked;
            m.moves = tm.moves;
            m.nmoves = tm.nmoves;
            for j in 0..4 {
                m.pp[j] = if j < tm.nmoves as usize { max_pp(d.mv(tm.moves[j])).min(5) } else { 0 };
            }
            m.boosts = tm.boosts;
            m.vol.moves_used = 0;
            m.vol.dragon_cheer = tm.vol.dragon_cheer;
            m.vol.focus_energy = tm.vol.focus_energy;
            m.vol.laser_focus = tm.vol.laser_focus;
            m.vol.stats_changed = true;
        }
        if imposter {
            cx.add(|| format!("|-transform|{}|{}|[from] ability: Imposter", self.ident(p), self.ident(t)));
        } else {
            cx.add(|| format!("|-transform|{}|{}", self.ident(p), self.ident(t)));
        }
        // setAbility(isFromFormeChange, isTransform): copied whatever it is (cantsuppress ones too: Disguise); the new
        // one starts
        let old = self.m(p).ability;
        let na = tm.ability;
        self.mm(p).ability = na;
        self.new_ability_state(p);
        if old != na {
            self.ability_on_start(cx, p);
        }
        true
    }

    // ------------------------------------------------------------------ Mega Evolution

    pub fn mega_evolve(&mut self, cx: &mut Ctx, p: Pos) {
        let Some(forme) = self.m(p).can_mega else { return };
        let s = p.side as usize;
        if self.sides[s].mega_used {
            return;
        }
        let d = dex();
        let sp = d.sp(forme);
        {
            let m = self.mm(p);
            m.species = forme;
            m.types = sp.types;
            m.added_type = Type::Typeless;
            let nature = &d.natures[m.nature as usize];
            let st = crate::team::calc_stats_at(sp, &m.sp, nature, m.level);
            // HP stays (Mega formes share their base HP)
            m.stats = [m.stats[HP], st[ATK], st[DEF], st[SPA], st[SPD], st[SPE]];
            let ab = sp.abilities.first().copied().unwrap_or(m.ability);
            m.ability = ab;
            m.base_ability = ab;
            m.weight_hg = sp.weight_hg;
            m.can_mega = None;
        }
        self.new_ability_state(p);
        self.sides[s].mega_used = true;
        for i in 0..self.sides[s].n as usize {
            self.sides[s].mons[i].can_mega = None;
        }
        cx.add(|| format!("|-mega|{}|{}", self.ident(p), d.sp(forme).name));
        self.ability_on_start(cx, p);
        self.update_all(cx);
        // AfterMega: White Herb's and Mirror Herb's onAnyAfterMega
        self.white_herb_all(cx);
        self.mirror_herb_all(cx);
    }

    // ------------------------------------------------------------------ fainting

    pub fn resolve_faints(&mut self, cx: &mut Ctx) {
        self.resolve_faints_ex(cx, true);
    }

    /// Showdown's resolveFaints; `check_win` false defers the win check (the hit loop's, unless the user fainted).
    pub fn resolve_faints_ex(&mut self, cx: &mut Ctx, mut check_win: bool) {
        let mut q: Vec<(u16, Pos)> = vec![];
        for p in Battle::all_positions() {
            let s = p.side as usize;
            let i = self.sides[s].active[p.slot as usize];
            if i == NONE {
                continue;
            }
            let m = &self.sides[s].mons[i as usize];
            if m.hp == 0 && !m.fainted {
                q.push((if m.faint_seq == 0 { u16::MAX } else { m.faint_seq }, p));
            }
        }
        if q.is_empty() {
            return;
        }
        q.sort_by_key(|x| x.0);
        let mut last = 0usize;
        let mut qi = 0;
        while qi < q.len() {
            let p = q[qi].1;
            qi += 1;
            let s = p.side as usize;
            let i = self.sides[s].active[p.slot as usize] as usize;
            cx.add(|| format!("|faint|{}", self.ident(p)));
            // Showdown counts the faint (side.totalFainted) before the Faint event
            self.sides[s].fainted_total += 1;
            // Destiny Bond's onFaint: its killer faints too, if still standing (queued after this batch)
            if let Some(src) = self.sides[s].mons[i].vol.dbond_src.take() {
                if self.sides[s].mons[i].vol.destiny_bond && self.mon(src).map_or(false, |m| m.hp > 0) {
                    cx.add(|| format!("|-activate|{}|move: Destiny Bond", self.ident(p)));
                    self.faint_queue_push(src);
                    q.push((0, src));
                    // a faint added to the queue while it runs turns the win check on (faintMessages)
                    check_win = true;
                }
            }
            // Receiver's onAllyFaint: the ally takes over the fainted Pokémon's ability
            let a = p.ally();
            if self.is_active_alive(a) && self.ability(a) == ids().a_receiver {
                let ab = self.sides[s].mons[i].ability;
                let ad = dex().ability(ab);
                if ab != NO_ABILITY && !ad.no_receiver {
                    self.mm(a).ability = ab;
                    self.new_ability_state(a);
                    cx.add(|| format!("|-ability|{}|{}|[from] ability: Receiver|[of] {}", self.ident(a), ad.name, self.ident(p)));
                    self.ability_on_start(cx, a);
                }
            }
            let fsp = self.action_speed(p);
            let m = &mut self.sides[s].mons[i];
            m.faint_speed = fsp;
            m.faint_status = m.status;
            m.fainted = true;
            m.faint_seq = 0;
            m.status = Status::None;
            m.switch_flag = false;
            self.sides[s].fainted_this_turn = true;
            // clear the fainted Pokémon's volatiles but keep it in the slot until replaced
            self.clear_volatile(s, i);
            self.sides[s].mons[i].boosts = [0; 7];
            last = s;
        }
        if check_win {
            self.check_win_last(cx, Some(last));
        }
    }

    pub fn check_win(&mut self, cx: &mut Ctx) {
        self.check_win_last(cx, None);
    }

    /// Showdown's checkWin: when both sides are out, the side whose Pokémon fainted last wins (Gen 5+).
    pub fn check_win_last(&mut self, cx: &mut Ctx, last: Option<usize>) {
        let l0 = self.pokemon_left(0);
        let l1 = self.pokemon_left(1);
        if l0 == 0 || l1 == 0 {
            self.ended = true;
            self.winner = if l0 == 0 && l1 == 0 { last.map(|s| s as u8) } else if l0 == 0 { Some(1) } else { Some(0) };
            self.request = RequestKind::None;
            let w = self.winner;
            cx.add(|| match w {
                Some(x) => format!("|win|p{}", x + 1),
                None => "|tie".to_string(),
            });
        }
    }

    // ------------------------------------------------------------------ residual

    /// End-of-turn effects in Showdown's residual order.
    fn residual(&mut self, cx: &mut Ctx) {
        self.residual_terrain = self.field.terrain;
        // the field, side and slot conditions Showdown's fieldEvent collects with the Pokémon's handlers (they run
        // apart here, but take part in its selection sort, whose swaps decide how later speed ties come out)
        let had_weather = self.field.weather != Weather::None;
        let had_future = [0, 1].map(|s| [0, 1].map(|sl| self.sides[s].future[sl].0 > 0));
        let had_wish = [0, 1].map(|s| [0, 1].map(|sl| self.sides[s].wish[sl].0 > 0));
        // (fieldEvent collects the status handlers first; one whose status changed since is skipped)
        for p in Battle::all_positions() {
            self.residual_status[p.side as usize][p.slot as usize] =
                self.mon(p).map_or((255, Status::None), |m| (m.team_index, m.status));
        }
        // per-turn volatiles end (duration 1 effects)
        for p in Battle::all_positions() {
            if let Some(m) = self.mon_mut(p) {
                m.vol.protect = ProtectKind::None;
                m.vol.flinch = false;
                m.vol.follow_me = false;
                m.vol.rage_powder = false;
                m.vol.beak_blast = false;
                m.vol.focus_punch = false;
                m.vol.focus_lost = false;
                m.vol.magic_coat = false;
                m.vol.quash = false;
                m.vol.round_boost = false;
                m.vol.round_ignore = false;
                m.vol.round_pending = 0;
                if !m.vol.stall_active {
                    m.vol.stall_counter = 1;
                }
                if m.vol.ally_switch > 0 {
                    m.vol.ally_switch -= 1;
                }
                m.vol.stall_active = false;
                if m.vol.laser_focus > 0 {
                    m.vol.laser_focus -= 1;
                }
                m.vol.electrify = false;
                if let Some((ls, li, n)) = m.vol.lock_on {
                    m.vol.lock_on = if n > 1 { Some((ls, li, n - 1)) } else { None };
                }
            }
        }
        for s in 0..2 {
            let c = &mut self.sides[s].cond;
            c.wide_guard = false;
            c.quick_guard = false;
            c.mat_block = false;
            c.crafty_shield = false;
        }

        // order 1: weather
        if self.field.weather != Weather::None {
            self.field.weather_turns = self.field.weather_turns.saturating_sub(1);
            if self.field.weather_turns == 0 {
                cx.add(|| "|-weather|none".to_string());
                self.field.weather = Weather::None;
                self.forecast_all(cx);
            } else {
                // the weather's Weather event on each active Pokémon, fastest first
                let mut order: Vec<(i32, Pos)> =
                    Battle::all_positions().into_iter().filter(|&p| self.is_active_alive(p)).map(|p| (self.action_speed(p), p)).collect();
                super::speed_sort(cx, &mut order, |a, b| b.0.cmp(&a.0));
                for (_, p) in order {
                    if self.is_active_alive(p) {
                        self.weather_event(cx, p);
                    }
                }
                // eachEvent('Weather') is followed by eachEvent('Update') (gen 7+): berries after the chip damage
                self.update_all(cx);
            }
            // Showdown's fieldEvent resolves faints after each handler
            self.resolve_faints(cx);
            if self.ended {
                return;
            }
        }
        // order 3: future attacks (Future Sight) land at the end of the turn after next, the slots by their
        // Pokémon's speed (fieldEvent's handler speed; an exact tie, which Showdown's shuffle decides, stays in
        // position order here)
        let mut fslots: Vec<(i32, usize, usize)> = Vec::new();
        for s in 0..2 {
            for slot in 0..2 {
                if self.sides[s].future[slot].0 == 0 {
                    continue;
                }
                let p = Pos::new(s, slot);
                let sp = if self.is_active_alive(p) { self.action_speed(p) } else { self.mon(p).map_or(0, |m| m.faint_speed) };
                fslots.push((sp, s, slot));
            }
        }
        fslots.sort_by(|a, b| b.0.cmp(&a.0));
        for (_, s, slot) in fslots {
            {
                let (t, src, mv) = self.sides[s].future[slot];
                if t == 0 {
                    continue;
                }
                self.sides[s].future[slot].0 = t - 1;
                if t == 1 {
                    self.future_hit(cx, Pos::new(s, slot), (src >> 4) as usize, src & 15, mv);
                    self.resolve_faints(cx);
                    // the future move's onEnd ends with checkWin
                    if !self.ended {
                        self.check_win(cx);
                    }
                    if self.ended {
                        return;
                    }
                }
            }
        }
        // Endure (a duration-1 volatile with no residual order) ends after everything else: it still holds
        // against a Future Sight landing this turn; so does Helping Hand, which boosts a Future Sight its holder
        // lands this turn
        for p in Battle::all_positions() {
            if let Some(m) = self.mon_mut(p) {
                m.vol.endure = false;
                m.vol.helping_hand = 0;
            }
        }
        // order 4: Wish
        for s in 0..2 {
            for slot in 0..2 {
                let (t, hp) = self.sides[s].wish[slot];
                if t > 0 {
                    self.sides[s].wish[slot].0 = t - 1;
                    if t == 1 {
                        let p = Pos::new(s, slot);
                        if self.is_active_alive(p) {
                            self.heal(cx, p, hp as u32);
                        }
                    }
                }
            }
        }
        self.resolve_faints(cx);
        if self.ended {
            return;
        }
        // per-Pokémon effects, by order then speed then sub-order
        const HANDLERS: [(u8, u8); 25] = [
            (5, 2), (5, 3), (5, 4), (6, 0), (7, 0), (8, 0), (9, 0), (10, 0), (12, 0), (13, 0), (13, 1), (14, 0), (14, 1), (15, 0), (16, 0), (17, 0), (18, 0), (20, 0), (22, 0), (23, 0),
            (24, 0), (28, 1), (28, 2), (28, 3), (29, 0),
        ];
        // Showdown's fieldEvent list, in its collection order: the field's conditions, then per side its
        // conditions and per active Pokémon its status, volatiles, ability, item, slot conditions and the terrain's
        // per-Pokémon handler. Entries: (order, speed, Showdown's subOrder, position, handler key's sub, runs).
        // Only the Pokémon handlers run from this list; the rest only take part in the sort.
        const NO_ORDER: u8 = 255;
        let mut entries = [(0u8, 0i32, 0u8, Pos::new(0, 0), 0u8, false); 4 * HANDLERS.len() + 40];
        let mut ne = 0;
        let mut put = |e: &mut [(u8, i32, u8, Pos, u8, bool)], o: u8, sp: i32, so: u8, p: Pos, sub: u8, run: bool| {
            e[ne] = (o, sp, so, p, sub, run);
            ne += 1;
        };
        let p0 = Pos::new(0, 0);
        {
            let f = &self.field;
            for (t, so) in [(f.trick_room, 1u8), (f.gravity, 2), (f.wonder_room, 5), (f.magic_room, 6)] {
                if t > 0 {
                    put(&mut entries, 27, 0, so, p0, 0, false);
                }
            }
            if f.fairy_lock > 0 {
                put(&mut entries, NO_ORDER, 0, 0, p0, 0, false);
            }
            if had_weather {
                put(&mut entries, 1, 0, 5, p0, 0, false);
            }
            if self.residual_terrain != Terrain::None {
                put(&mut entries, 27, 0, 7, p0, 0, false);
            }
        }
        for s in 0..2usize {
            let c = self.sides[s].cond;
            for (t, so) in [
                (c.reflect, 1u8), (c.light_screen, 2), (c.safeguard, 3), (c.mist, 4), (c.tailwind, 5), (c.lucky_chant, 6),
                (c.aurora_veil, 10),
            ] {
                if t > 0 {
                    put(&mut entries, 26, 0, so, p0, 0, false);
                }
            }
            for slot in 0..2usize {
                let p = Pos::new(s, slot);
                let Some(m) = self.mon(p).copied() else { continue };
                let alive = self.is_active_alive(p);
                if !alive && !m.fainted {
                    continue;
                }
                let sp = if alive { self.action_speed(p) } else { m.faint_speed };
                let keep_status = !self.can_switch(s);
                // Showdown's subOrders: a volatile 2, an ability 7, an item 8, unless the effect names one
                let ab_29 = {
                    let k = ids();
                    let a = if alive { self.ability(p) } else { m.ability };
                    a == k.a_hungerswitch || a == k.a_opportunist
                };
                let groups: [&[(u8, u8, u8)]; 4] = [
                    &[(9, 0, 2), (10, 0, 2)],
                    &[(6, 0, 2), (7, 0, 2), (8, 0, 2), (12, 0, 2), (13, 0, 2), (13, 1, 2), (14, 0, 2), (14, 1, 2), (15, 0, 2),
                        (16, 0, 2), (17, 0, 2), (18, 0, 2), (20, 0, 2), (22, 0, 2), (23, 0, 2), (24, 0, 2), (28, 1, 1)],
                    &[(5, 3, 3), (28, 2, 2)],
                    &[(5, 4, 4), (28, 3, 3)],
                ];
                for (gi, g) in groups.iter().enumerate() {
                    for &(o, sub, so) in g.iter() {
                        let applies =
                            if alive { self.residual_applies(p, o, sub) } else { self.residual_applies_fainted(&m, keep_status, o, sub) };
                        if applies {
                            put(&mut entries, o, sp, so, p, sub, true);
                        }
                    }
                    // order 29: Hunger Switch and Opportunist with the ability, the herbs with the item
                    if (gi == 2 && ab_29) || (gi == 3 && !ab_29) {
                        let applies =
                            if alive { self.residual_applies(p, 29, 0) } else { self.residual_applies_fainted(&m, keep_status, 29, 0) };
                        if applies {
                            put(&mut entries, 29, sp, if gi == 2 { 7 } else { 8 }, p, 0, true);
                        }
                    }
                }
                // slot conditions: Future Sight (3), Wish (4), Revival Blessing (no order)
                if had_future[s][slot] {
                    put(&mut entries, 3, sp, 3, p, 0, false);
                }
                if had_wish[s][slot] {
                    put(&mut entries, 4, sp, 3, p, 0, false);
                }
                if self.sides[s].revival[slot] {
                    put(&mut entries, NO_ORDER, sp, 3, p, 0, false);
                }
                // the terrain's per-Pokémon handler (Grassy Terrain's heal)
                let applies = if alive { self.residual_applies(p, 5, 2) } else { self.residual_applies_fainted(&m, keep_status, 5, 2) };
                if applies {
                    put(&mut entries, 5, sp, 2, p, 2, true);
                }
            }
        }
        let entries = &mut entries[..ne];
        super::speed_sort(cx, entries, |a, b| a.0.cmp(&b.0).then(b.1.cmp(&a.1)).then(a.2.cmp(&b.2)));
        // side conditions (26) and field conditions (27) go between orders 25 and 28
        let mut did_side_field = false;
        for &mut (order, _, _, p, sub, run) in entries {
            if !run {
                continue;
            }
            if order >= 28 && !did_side_field {
                self.end_roost();
                self.residual_side_field(cx);
                did_side_field = true;
            }
            if self.ended {
                return;
            }
            if !self.is_active_alive(p) {
                continue;
            }
            self.residual_one(cx, p, order, sub);
            // a volatile ending by its duration (Perish Song's count reaching 0) skips the faint check
            if order == 24 && self.mon(p).map_or(false, |m| m.vol.perish == 0) {
                continue;
            }
            self.resolve_faints(cx);
            if self.ended {
                return;
            }
        }
        if !did_side_field {
            self.end_roost();
            self.residual_side_field(cx);
        }
        // lockedmove's duration and onResidual (no order: after the others): a lock whose move didn't run this
        // turn (flinch, paralysis, sleep...) expires first, confusing on what was its last turn; one whose move ran
        // ends without confusion if its user is asleep now
        for p in Battle::all_positions() {
            if !self.is_active_alive(p) {
                continue;
            }
            let m = self.m(p);
            if let Some((_, left, _)) = m.vol.locked_move {
                if !m.vol.lock_used {
                    self.mm(p).vol.locked_move = None;
                    if left <= 1 {
                        self.try_confuse(cx, p, None, None);
                    }
                } else if m.status == Status::Slp {
                    self.mm(p).vol.locked_move = None;
                }
            }
            self.mm(p).vol.lock_used = false;
        }
        self.update_all(cx);
    }

    /// Roost's volatile ends at residual order 25 (after the terrain heal, which sees the user grounded).
    fn end_roost(&mut self) {
        for p in Battle::all_positions() {
            if let Some(m) = self.mon_mut(p) {
                m.vol.roost = false;
            }
        }
    }

    /// The Weather event at the end of the turn: sandstorm damage, Solar Power, Dry Skin, Rain Dish, Ice Body.
    fn weather_event(&mut self, cx: &mut Ctx, p: Pos) {
        let k = ids();
        let w = self.weather();
        let m = *self.m(p);
        let maxhp = m.maxhp as u32;
        let ab = self.ability(p);
        let umbrella = self.item(p) == k.i_utilityumbrella;
        if w == Weather::Sand {
            let immune = m.has_type(Type::Rock)
                || m.has_type(Type::Ground)
                || m.has_type(Type::Steel)
                || ab == k.a_sandveil
                || ab == k.a_sandrush
                || ab == k.a_sandforce
                || ab == k.a_overcoat
                || ab == k.a_magicguard
                || self.item(p) == k.i_safetygoggles
                // Dig / Dive's onImmunity: underground or underwater
                || matches!(m.vol.charging, Some((mv, _)) if mv == k.m_dig || mv == k.m_dive);
            if !immune {
                self.damage(cx, p, (maxhp / 16).max(1), Cause::Weather);
            }
            return;
        }
        if umbrella && matches!(w, Weather::Sun | Weather::Rain) {
            return;
        }
        match (w, ab) {
            (Weather::Sun, a) if a == k.a_solarpower || a == k.a_dryskin => {
                self.damage(cx, p, (maxhp / 8).max(1), Cause::Ability(p));
            }
            (Weather::Rain, a) if a == k.a_dryskin => {
                self.heal(cx, p, (maxhp / 8).max(1));
            }
            (Weather::Rain, a) if a == k.a_raindish => {
                self.heal(cx, p, (maxhp / 16).max(1));
            }
            (Weather::Snow, a) if a == k.a_icebody => {
                self.heal(cx, p, (maxhp / 16).max(1));
            }
            _ => {}
        }
    }

    /// Whether the Pokémon at `p` has the residual handler (order, sub) at all (Showdown sorts only those).
    /// A future attack's onEnd: the source hits the Pokémon now in the slot (not itself), with its own stats even
    /// from the bench: the source is put in a field slot of its side for the hit (not the target's).
    fn future_hit(&mut self, cx: &mut Ctx, t: Pos, src_side: usize, src_ti: u8, mv: MoveId) {
        if !self.is_active_alive(t) {
            return;
        }
        let sd = &self.sides[src_side];
        let fainted = sd.mons[src_ti as usize].fainted || sd.mons[src_ti as usize].hp == 0;
        let (src, swapped) = match sd.active.iter().position(|&x| x == src_ti) {
            Some(slot) => (Pos::new(src_side, slot), None),
            None => {
                let slot = if src_side == t.side as usize { 1 - t.slot as usize } else { 0 };
                let old = self.sides[src_side].active[slot];
                self.sides[src_side].active[slot] = src_ti;
                (Pos::new(src_side, slot), Some(old))
            }
        };
        if src == t {
            if let Some(old) = swapped {
                self.sides[src_side].active[src.slot as usize] = old;
            }
            return;
        }
        // a source that isn't active (benched or fainted) has its ability and item ignored; a fainted one still hits
        let inactive = swapped.is_some() || fainted;
        let saved = *self.m(src);
        if inactive {
            let m = self.mm(src);
            m.ability = NO_ABILITY;
            m.item = NO_ITEM;
            if fainted {
                m.hp = 1;
                m.fainted = false;
            }
        }
        cx.add(|| format!("|-end|{}|move: {}", self.ident(t), dex().mv(mv).name));
        // (futuremove's onEnd sets activeMove to null after the hit, so it never becomes battle.lastMove)
        let mut am = crate::sim::damage::ActiveMove::new(mv);
        am.ignore_immunity = false;
        if self.ability(src) == ids().a_infiltrator {
            am.infiltrates = true;
        }
        let mut targets = vec![t];
        self.future_src_inactive = inactive;
        self.future_displaced = swapped.filter(|&o| o != NONE).map(|o| (src, o));
        self.try_spread_move_hit(cx, src, &mut am, &mut targets);
        self.future_src_inactive = false;
        self.future_displaced = None;
        // futuremove's onEnd: an active source's Life Orb takes its 1/10 whatever the hit did (gen 5+)
        if !inactive && self.is_active_alive(src) && self.item(src) == ids().i_lifeorb && !self.m(src).force_switch {
            let d = (self.m(src).maxhp as u32 / 10).max(1);
            self.damage(cx, src, d, Cause::Item);
        }
        if inactive {
            let m = self.mm(src);
            m.ability = saved.ability;
            m.item = saved.item;
            m.hp = saved.hp;
            m.fainted = saved.fainted;
        }
        if let Some(old) = swapped {
            self.sides[src_side].active[src.slot as usize] = old;
        }
    }

    fn residual_status_kept(&self, p: Pos) -> bool {
        let m = self.m(p);
        self.residual_status[p.side as usize][p.slot as usize] == (m.team_index, m.status)
    }

    /// The handlers a fainted Pokémon left in its slot brings to the residual sort: its ability's and item's (the
    /// volatiles are gone), its status's only while checkFainted hasn't made it 'fnt' (no replacement), and the
    /// Grassy Terrain heal collected for each slot.
    fn residual_applies_fainted(&self, m: &Mon, keep_status: bool, order: u8, sub: u8) -> bool {
        let k = ids();
        let (a, i) = (m.ability, m.item);
        match (order, sub) {
            (5, 2) => self.field.terrain == Terrain::Grassy && self.residual_terrain == Terrain::Grassy,
            (5, 3) => a == k.a_shedskin || a == k.a_hydration || a == k.a_healer,
            (5, 4) => i == k.i_leftovers || i == k.i_blacksludge,
            (9, _) => keep_status && matches!(m.faint_status, Status::Psn | Status::Tox),
            (10, _) => keep_status && m.faint_status == Status::Brn,
            (28, 2) => a == k.a_speedboost || a == k.a_moody || a == k.a_pickup || a == k.a_harvest,
            (28, 3) => i == k.i_flameorb || i == k.i_toxicorb,
            (29, _) => a == k.a_hungerswitch || i == k.i_whiteherb || i == k.i_mirrorherb || a == k.a_opportunist,
            _ => false,
        }
    }

    fn residual_applies(&self, p: Pos, order: u8, sub: u8) -> bool {
        let k = ids();
        let m = self.m(p);
        match (order, sub) {
            (5, 2) => self.field.terrain == Terrain::Grassy && self.residual_terrain == Terrain::Grassy,
            (5, 3) => {
                let a = self.ability(p);
                a == k.a_shedskin || a == k.a_hydration || a == k.a_healer
            }
            // (items as held: Showdown collects the handlers from getItem() and checks Magic Room / Klutz as each
            // runs, so an orb still acts the turn Magic Room ends)
            (5, 4) => {
                let i = m.item;
                i == k.i_leftovers || i == k.i_blacksludge
            }
            (6, _) => m.vol.aqua_ring,
            (7, _) => m.vol.ingrain,
            (8, _) => m.vol.leech_seed.is_some(),
            (9, _) => matches!(m.status, Status::Psn | Status::Tox) && self.residual_status_kept(p),
            (10, _) => m.status == Status::Brn && self.residual_status_kept(p),
            (12, _) => m.vol.curse,
            (13, 0) => m.vol.partial_trap > 0,
            (13, 1) => m.vol.salt_cure,
            (14, 0) => m.vol.syrup_bomb > 0,
            (14, 1) => m.vol.octolock.is_some(),
            (15, _) => m.vol.taunt_turns > 0,
            (16, _) => m.vol.encore_turns > 0,
            (17, _) => m.vol.disable_turns > 0,
            (18, _) => m.vol.magnet_rise > 0,
            (20, _) => m.vol.heal_block > 0,
            (22, _) => m.vol.throat_chop > 0,
            (23, _) => m.vol.yawn > 0,
            (24, _) => m.vol.perish > 0,
            (28, 1) => m.vol.uproar > 0,
            (28, 2) => {
                let a = self.ability(p);
                a == k.a_speedboost || a == k.a_moody || (a == k.a_slowstart && m.vol.slow_start > 0) || a == k.a_pickup
                    || (a == k.a_cudchew && m.vol.cud_chew.is_some()) || a == k.a_harvest
            }
            (28, 3) => {
                let i = m.item;
                i == k.i_flameorb || i == k.i_toxicorb
            }
            (29, _) => (self.ability(p) == k.a_hungerswitch && (m.species == k.s_morpeko || m.species == k.s_morpekohangry)) || m.item == k.i_whiteherb || m.item == k.i_mirrorherb || self.ability(p) == k.a_opportunist,
            _ => false,
        }
    }

    fn residual_one(&mut self, cx: &mut Ctx, p: Pos, order: u8, sub: u8) {
        let k = ids();
        let m = *self.m(p);
        let maxhp = m.maxhp as u32;
        match (order, sub) {
            (5, 2) => {
                let semi = matches!(m.vol.charging, Some((mv, _)) if super::moves::two_turn(mv) == Some(true));
                if self.field.terrain == Terrain::Grassy && self.residual_terrain == Terrain::Grassy && self.field.terrain_turns > 0 && self.is_grounded(p) && !semi && m.hp < m.maxhp {
                    self.heal(cx, p, (maxhp / 16).max(1));
                }
            }
            (5, 3) => {
                let ab = self.ability(p);
                if ab == k.a_shedskin && m.status != Status::None && cx.chance(1, 3) {
                    self.cure_status(cx, p);
                } else if ab == k.a_hydration && m.status != Status::None && self.weather_for(p) == Weather::Rain {
                    self.cure_status(cx, p);
                } else if ab == k.a_healer {
                    if let Some(a) = self.ally_alive(p) {
                        if self.m(a).status != Status::None && cx.chance(1, 2) {
                            self.cure_status(cx, a);
                        }
                    }
                }
            }
            (5, 4) => {
                let it = self.item(p);
                if it == k.i_leftovers && m.hp < m.maxhp {
                    self.heal(cx, p, (maxhp / 16).max(1));
                } else if it == k.i_blacksludge {
                    if m.has_type(Type::Poison) {
                        if m.hp < m.maxhp {
                            self.heal(cx, p, (maxhp / 16).max(1));
                        }
                    } else {
                        self.damage(cx, p, (maxhp / 8).max(1), Cause::Item);
                    }
                }
            }
            // Aqua Ring and Ingrain: Big Root's TryHeal takes 1.3x of them
            (6, _) => {
                if m.vol.aqua_ring {
                    let h = (maxhp / 16).max(1);
                    let h = if self.item(p) == k.i_bigroot { crate::sim::apply_mod(h, 5324) } else { h };
                    self.heal(cx, p, h);
                }
            }
            (7, _) => {
                if m.vol.ingrain {
                    let h = (maxhp / 16).max(1);
                    let h = if self.item(p) == k.i_bigroot { crate::sim::apply_mod(h, 5324) } else { h };
                    self.heal(cx, p, h);
                }
            }
            (8, _) => {
                if let Some((ss, sslot)) = m.vol.leech_seed {
                    let src = Pos { side: ss, slot: sslot };
                    // nothing to leech into: no drain at all
                    let d = if self.is_active_alive(src) { self.damage(cx, p, (maxhp / 8).max(1), Cause::Other) } else { 0 };
                    if self.is_active_alive(src) && d > 0 {
                        self.drain_heal(cx, src, p, d);
                    }
                }
            }
            (9, _) => {
                if matches!(m.status, Status::Psn | Status::Tox) {
                    // tox's stage rises even when Magic Guard or Poison Heal stops the damage
                    let dmg = if m.status == Status::Psn {
                        (maxhp / 8).max(1)
                    } else {
                        let stage = (m.status_turns + 1).min(15);
                        self.mm(p).status_turns = stage;
                        (maxhp / 16).max(1) * stage as u32
                    };
                    if self.ability(p) == k.a_poisonheal {
                        self.heal(cx, p, maxhp / 8);
                    } else if self.ability(p) != k.a_magicguard {
                        self.damage(cx, p, dmg, Cause::Status);
                    }
                }
            }
            (10, _) => {
                if m.status == Status::Brn {
                    let div = if self.ability(p) == k.a_heatproof { 32 } else { 16 };
                    self.damage(cx, p, (maxhp / div).max(1), Cause::Status);
                }
            }
            (12, _) => {
                if m.vol.curse {
                    self.damage(cx, p, (maxhp / 4).max(1), Cause::Other);
                }
            }
            (13, 0) => {
                // Showdown: the trap ends silently once its source has fainted or left the field
                let gone = m.vol.ptrap_source.map_or(false, |(s, i)| {
                    let side = &self.sides[s as usize];
                    // (or came back in this turn: activeTurns 0)
                    side.mons[i as usize].hp == 0 || !side.mons[i as usize].active || side.mons[i as usize].active_turns == 0
                });
                if m.vol.partial_trap > 0 && gone {
                    let v = &mut self.mm(p).vol;
                    v.partial_trap = 0;
                    v.ptrap_source = None;
                } else if m.vol.partial_trap > 0 {
                    let left = m.vol.partial_trap - 1;
                    self.mm(p).vol.partial_trap = left;
                    if left == 0 {
                        self.mm(p).vol.ptrap_source = None;
                    } else {
                        let big = m.vol.ptrap_big;
                        self.damage(cx, p, (maxhp / if big { 6 } else { 8 }).max(1), Cause::Other);
                    }
                }
            }
            (13, 1) => {
                if m.vol.salt_cure {
                    let div = if m.has_type(Type::Water) || m.has_type(Type::Steel) { 8 } else { 16 };
                    self.damage(cx, p, (maxhp / div).max(1), Cause::Other);
                }
            }
            (14, 1) => {
                // Octolock's onResidual: ends silently once its source has left or fainted
                if let Some((ss, si)) = m.vol.octolock {
                    let side = &self.sides[ss as usize];
                    let src = side.active.iter().position(|&x| x == si).map(|slot| Pos::new(ss as usize, slot));
                    match src {
                        Some(q) if side.mons[si as usize].hp > 0 && side.mons[si as usize].active_turns > 0 => {
                            self.boost(cx, p, &[0, -1, 0, -1, 0, 0, 0], Some(q), Some(k.m_octolock), false);
                        }
                        _ => {
                            self.mm(p).vol.octolock = None;
                            cx.add(|| format!("|-end|{}|Octolock|[partiallytrapped]|[silent]", self.ident(p)));
                        }
                    }
                }
            }
            (14, _) => {
                // duration 4: it ends (silently, no drop) at the residual that takes it to 0
                if m.vol.syrup_bomb > 0 {
                    self.mm(p).vol.syrup_bomb -= 1;
                    if self.m(p).vol.syrup_bomb == 0 {
                        self.mm(p).vol.syrup_source = None;
                    } else {
                        // boost({spe: -1}, pokemon, effectState.source): a foe source sets off Defiant / Competitive
                        let src = self.m(p).vol.syrup_source.and_then(|(s, i)| {
                            self.sides[s as usize].active.iter().position(|&x| x == i).map(|slot| Pos::new(s as usize, slot))
                        });
                        self.boost(cx, p, &[0, 0, 0, 0, -1, 0, 0], src, None, true);
                    }
                }
            }
            (15, _) => {
                if m.vol.taunt_turns > 0 {
                    self.mm(p).vol.taunt_turns -= 1;
                }
            }
            (16, _) => {
                if m.vol.encore_turns > 0 {
                    let mm = self.mm(p);
                    mm.vol.encore_turns -= 1;
                    // encore ends early if the move runs out of PP
                    if mm.pp[mm.vol.encore_move as usize] == 0 {
                        mm.vol.encore_turns = 0;
                    }
                }
            }
            (17, _) => {
                if m.vol.disable_turns > 0 {
                    self.mm(p).vol.disable_turns -= 1;
                }
            }
            (18, _) => {
                if m.vol.magnet_rise > 0 {
                    self.mm(p).vol.magnet_rise -= 1;
                    if self.m(p).vol.magnet_rise == 0 {
                        cx.add(|| format!("|-end|{}|Magnet Rise", self.ident(p)));
                    }
                }
            }
            (20, _) => {
                if m.vol.heal_block > 0 {
                    self.mm(p).vol.heal_block -= 1;
                }
            }
            (22, _) => {
                if m.vol.throat_chop > 0 {
                    self.mm(p).vol.throat_chop -= 1;
                }
            }
            (23, _) => {
                if m.vol.yawn > 0 {
                    self.mm(p).vol.yawn -= 1;
                    if m.vol.yawn == 1 {
                        self.try_set_status(cx, p, Status::Slp, None, None);
                    }
                }
            }
            (24, _) => {
                if m.vol.perish > 0 {
                    let left = m.vol.perish - 1;
                    self.mm(p).vol.perish = left;
                    cx.add(|| format!("|-start|{}|perish{}", self.ident(p), left));
                    if left == 0 {
                        self.faint_queue_push(p);
                    }
                }
            }
            (28, 1) => {
                let left = self.m(p).vol.uproar - 1;
                self.mm(p).vol.uproar = left;
                if left == 0 {
                    cx.add(|| format!("|-end|{}|Uproar", self.ident(p)));
                } else if self.m(p).vol.throat_chop > 0 {
                    self.mm(p).vol.uproar = 0;
                    cx.add(|| format!("|-end|{}|Uproar", self.ident(p)));
                } else {
                    cx.add(|| format!("|-start|{}|Uproar|[upkeep]", self.ident(p)));
                }
            }
            (28, 2) => {
                if self.ability(p) == k.a_speedboost && m.active_turns > 0 {
                    self.boost(cx, p, &[0, 0, 0, 0, 1, 0, 0], Some(p), None, false);
                }
                if self.ability(p) == k.a_slowstart && m.active_turns > 0 && self.m(p).vol.slow_start > 0 {
                    let left = self.m(p).vol.slow_start - 1;
                    self.mm(p).vol.slow_start = left;
                    if left == 0 {
                        cx.add(|| format!("|-end|{}|Slow Start", self.ident(p)));
                    }
                }
                // Pickup: empty-handed, it takes an item another active Pokémon used up this turn
                if self.ability(p) == k.a_pickup && self.m(p).item == NO_ITEM {
                    let tg: Vec<Pos> = Battle::all_positions()
                        .into_iter()
                        .filter(|&q| q != p && self.is_active_alive(q))
                        .filter(|&q| self.m(q).last_item != NO_ITEM && self.m(q).used_item_this_turn)
                        .collect();
                    if !tg.is_empty() {
                        let q = tg[cx.random(tg.len() as u32) as usize];
                        let it = self.m(q).last_item;
                        self.mm(q).last_item = NO_ITEM;
                        cx.add(|| format!("|-item|{}|{}|[from] ability: Pickup", self.ident(p), dex().item(it).name));
                        let mm = self.mm(p);
                        mm.item = it;
                        mm.item_lost = false;
                        self.item_gained(cx, p);
                    }
                }
                // Harvest: in sun, or half the time, the last berry eaten grows back
                if self.ability(p) == k.a_harvest && (self.weather() == Weather::Sun || cx.chance(1, 2)) {
                    let m = self.m(p);
                    let li = m.last_item;
                    if m.hp > 0 && m.item == NO_ITEM && li != NO_ITEM && dex().item(li).is_berry {
                        let mm = self.mm(p);
                        mm.item = li;
                        mm.last_item = NO_ITEM;
                        mm.item_lost = false;
                        cx.add(|| format!("|-item|{}|{}|[from] ability: Harvest", self.ident(p), dex().item(li).name));
                    }
                }
                if self.ability(p) == k.a_cudchew {
                    if let Some((berry, c)) = self.m(p).vol.cud_chew {
                        if c <= 1 {
                            self.mm(p).vol.cud_chew = None;
                            cx.add(|| format!("|-activate|{}|ability: Cud Chew", self.ident(p)));
                            cx.add(|| format!("|-enditem|{}|{}|[eat]", self.ident(p), dex().item(berry).name));
                            self.eat_berry_effect(cx, p, berry);
                        } else {
                            self.mm(p).vol.cud_chew = Some((berry, c - 1));
                        }
                    }
                }
                if self.ability(p) == k.a_moody {
                    // Showdown's Moody: +2 to a random stat below +6, then -1 to another above -6 (no accuracy or
                    // evasion)
                    let bs = self.m(p).boosts;
                    let up: Vec<usize> = (0..5).filter(|&i| bs[i] < 6).collect();
                    let plus = if up.is_empty() { None } else { Some(up[cx.random(up.len() as u32) as usize]) };
                    let down: Vec<usize> = (0..5).filter(|&i| bs[i] > -6 && Some(i) != plus).collect();
                    let minus = if down.is_empty() { None } else { Some(down[cx.random(down.len() as u32) as usize]) };
                    let mut b = [0i8; 7];
                    if let Some(i) = plus {
                        b[i] = 2;
                    }
                    if let Some(i) = minus {
                        b[i] = -1;
                    }
                    self.boost(cx, p, &b, Some(p), None, false);
                }
            }
            (28, 3) => {
                let it = self.item(p);
                if it == k.i_flameorb {
                    self.try_set_status(cx, p, Status::Brn, Some(p), None);
                } else if it == k.i_toxicorb {
                    self.try_set_status(cx, p, Status::Tox, Some(p), None);
                }
            }
            (29, _) => {
                // Hunger Switch flips Morpeko's forme every turn
                let sp = self.m(p).species;
                if self.ability(p) == k.a_hungerswitch && (sp == k.s_morpeko || sp == k.s_morpekohangry) {
                    let want = if sp == k.s_morpeko { k.s_morpekohangry } else { k.s_morpeko };
                    let (s, i) = (p.side as usize, self.sides[p.side as usize].active[p.slot as usize] as usize);
                    self.set_species(s, i, want);
                    cx.add(|| format!("|-formechange|{}|{}|", self.ident(p), dex().sp(want).name));
                }
                self.white_herb(cx, p);
                self.mirror_herb(cx, p);
            }
            _ => {}
        }
    }

    /// Side conditions (order 26) then field conditions (order 27), each its own handler in Showdown's sub-order:
    /// one that lasts on is followed by a faint check (one that ends is not).
    fn residual_side_field(&mut self, cx: &mut Ctx) {
        // sub-orders: Reflect 1, Light Screen 2, Safeguard 3, Mist 4, Tailwind 5, Lucky Chant 6, Aurora Veil 10
        for which in 0..7u8 {
            for s in 0..2 {
                let c = &mut self.sides[s].cond;
                let t = match which {
                    0 => &mut c.reflect,
                    1 => &mut c.light_screen,
                    2 => &mut c.safeguard,
                    3 => &mut c.mist,
                    4 => &mut c.tailwind,
                    5 => &mut c.lucky_chant,
                    _ => &mut c.aurora_veil,
                };
                if *t > 0 {
                    *t -= 1;
                    if *t > 0 {
                        self.resolve_faints(cx);
                        if self.ended {
                            return;
                        }
                    }
                }
            }
        }
        // Trick Room 1, Gravity 2, Wonder Room 5, Magic Room 6, terrain 7
        for which in 0..4u8 {
            let f = &mut self.field;
            let t = match which {
                0 => &mut f.trick_room,
                1 => &mut f.gravity,
                2 => &mut f.wonder_room,
                _ => &mut f.magic_room,
            };
            if *t > 0 {
                *t -= 1;
                if *t > 0 {
                    self.resolve_faints(cx);
                    if self.ended {
                        return;
                    }
                }
            }
        }
        // Fairy Lock (no residual order: last, and it ends silently)
        self.field.fairy_lock = self.field.fairy_lock.saturating_sub(1);
        if self.field.terrain != Terrain::None && self.field.terrain == self.residual_terrain {
            self.field.terrain_turns = self.field.terrain_turns.saturating_sub(1);
            if self.field.terrain_turns == 0 {
                self.clear_terrain(cx);
            } else {
                self.resolve_faints(cx);
            }
        }
    }

    // ------------------------------------------------------------------ end of turn

    fn end_turn(&mut self, cx: &mut Ctx) {
        self.turn += 1;
        for s in 0..2 {
            self.sides[s].revival = [false; 2];
        }
        let t = self.turn;
        self.mid_turn = false;
        let mut src_on = [[false; 6]; 2];
        for s in 0..2 {
            for i in 0..6 {
                let m = &self.sides[s].mons[i];
                src_on[s][i] = m.active && !m.fainted && m.hp > 0;
            }
        }
        for s in 0..2 {
            self.sides[s].fainted_last_turn = self.sides[s].fainted_this_turn;
            self.sides[s].fainted_this_turn = false;
            for slot in 0..2 {
                let i = self.sides[s].active[slot];
                if i == NONE {
                    continue;
                }
                let m = &mut self.sides[s].mons[i as usize];
                m.move_this_turn = None;
                m.newly_switched = false;
                if m.vol.recharge {
                    m.vol.recharge_left = m.vol.recharge_left.saturating_sub(1);
                    if m.vol.recharge_left == 0 {
                        m.vol.recharge = false;
                    }
                }
                m.move_last_turn_failed = m.move_this_turn_failed;
                m.move_this_turn_failed = false;
                m.move_last_turn_ok = m.move_this_turn_ok;
                m.move_this_turn_ok = false;
                if t != 1 {
                    m.used_item_this_turn = false;
                    m.stats_raised_this_turn = false;
                    m.stats_lowered_this_turn = false;
                    m.hurt_this_turn = false;
                    m.hurt_by = 0;
                }
                m.last_damage_taken = 0;
                m.vol.counter_chosen = false;
                m.vol.mirror_coat_chosen = false;
                m.vol.counter_hit = None;
                m.vol.mirror_coat_hit = None;
                // (attackedBy: an attacker no longer on the field is forgotten at the turn's end)
                for o in m.vol.older_foe_hits.iter_mut() {
                    if o.map_or(false, |h| !src_on[h.0.side as usize][h.2 as usize]) {
                        *o = None;
                    }
                }
                if m.vol.older_foe_hits[0].is_none() {
                    m.vol.older_foe_hits = [m.vol.older_foe_hits[1], None];
                }
                if let Some(h) = m.vol.last_foe_hit.as_mut() {
                    h.2 = false;
                    if !src_on[h.0.side as usize][h.3 as usize] {
                        // the latest hit from an attacker still on the field takes its place
                        m.vol.last_foe_hit = m.vol.older_foe_hits[0].map(|o| (o.0, o.1, false, o.2));
                        m.vol.older_foe_hits = [m.vol.older_foe_hits[1], None];
                    }
                }
                if !m.fainted {
                    m.active_turns = m.active_turns.saturating_add(1);
                }
            }
        }
        self.end_turn_disable_checks();
        self.request = RequestKind::Move;
        cx.add(|| format!("|turn|{}", t));
    }

    fn end_turn_disable_checks(&mut self) {
        // nothing stored: usable_moves() derives disabled moves on demand
    }
}

trait MaybeAbility {
    fn a_mycelium_or_myceliummight(&self) -> AbilityId;
}
impl MaybeAbility for crate::ids::Ids {
    fn a_mycelium_or_myceliummight(&self) -> AbilityId {
        self.a_myceliummight
    }
}
