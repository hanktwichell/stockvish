//! What one player knows of a game, and full battles made from it: its own side as its requests show it, the foe's as the log
//! shows it, with a guess (`Sets`) for all that is hidden.
use pikapro::state::*;
use pikapro::*;
use pikapro_data::gen9::{abilities as ab, items as it, species as sp};
use pikapro_data::*;
use pikapro_teams::random_battle::RandomSet;
use pikapro_view::*;
use pikapro_view::ItemState as Item;
use pikapro_view::AbilityState as Abil;
use std::collections::HashMap;

/// What a side chose in a turn, as far as the log shows it: a move (with Terastallization or not) or the row it switched to.
#[derive(Clone, Copy, Default, Debug)]
pub struct Did { pub mv: Option<(MoveId, bool)>, pub to: Option<u8>, pub over: bool }
/// What the foe's choices say of its sets: how things stood when it last chose, turns not read yet, and by row and set (`guess::Pool::class`) the logarithm of its odds.
#[derive(Clone, Default)]
pub struct Read { /// Guesses keep to the generator's rules for a whole team.
    pub mates: bool, pub start: Option<Box<Known>>, /// Of each: what both sides chose, and what was seen.
    pub todo: Vec<(Box<Known>, [Did; 2], crate::replay::Saw)>, pub odds: HashMap<(u8, u32), f32>, did: [Did; 2], moved: bool, saw: crate::replay::Saw }
/// What a player knows, kept up to date from what the server tells it.
#[derive(Clone)]
pub struct Known { pub me: SideId, /// Only watching, with exact HP (a replay): nobody's requests.
    pub watch: bool, pub log: PublicTracker, pub own: OwnOverlay, pub team: OwnTeam, /// The end of this turn has passed: only replacements are left of it.
    pub over: bool, pub last_move: Option<MoveId>, /// Hits taken by each side's rows (Rage Fist), and the turn of each side's last faint.
    pub hits: [[u8; 8]; 2], pub fell: [Option<u16>; 2], /// What each row's item cannot be, from what did not happen (`NOT_*`).
    pub not: [[u8; 8]; 2], /// Of the one out: hits its substitute has stood, and the berry it ate (turn, row) that Cud Chew brings back a turn later.
    pub sub: [u8; 2], pub berry: [Option<(u16, u8, ItemId)>; 2], chews: bool, pub read: Read, /// In play: the game so far, turn by turn, for a model of people (`folk`).
    pub story: Option<Box<crate::folk::Story>> }
pub const NOT_BOOTS: u8 = 1; pub const NOT_LEFTOVERS: u8 = 2; pub const NOT_ORB: u8 = 4; pub const NOT_CHOICE: u8 = 8;
impl Known {
    pub fn new(me: SideId, f: &Format) -> Known { Known { story: Some(Box::new(crate::folk::Story::new(Known { watch: true, ..Known::bare(SideId::P1, f) }))), ..Known::bare(me, f) } }
    fn bare(me: SideId, f: &Format) -> Known { Known { story: None, me, watch: false, log: PublicTracker::for_format(f), own: OwnOverlay::default(), team: OwnTeam::default(), over: true, last_move: None, hits: [[0; 8]; 2], fell: [None; 2], not: [[0; 8]; 2], sub: [0; 2], berry: [None; 2], chews: false, read: Read::default() } }
    pub fn watching(f: &Format) -> Known { Known { watch: true, log: PublicTracker::new(ViewConfig::new(f).with_hp(HpReport::Exact)), ..Known::bare(SideId::P1, f) } }
    pub fn event(&mut self, e: &BattleEvent) {
        if let Some(s) = &mut self.story { s.event(e) }
        match e { BattleEvent::Turn { .. } => self.over = false, BattleEvent::Upkeep => self.over = true, BattleEvent::Move { move_id, .. } => self.last_move = Some(*move_id), _ => {} }
        let before = match e { BattleEvent::Move { .. } => [0, 1].map(|s| self.log.sides[s].slots[0].choice_move), _ => [None; 2] };
        self.log.apply(e); self.note(e); let at = match e { BattleEvent::Switch { actor, .. } | BattleEvent::Drag { actor, .. } => Some(actor), BattleEvent::Damage { target, .. } | BattleEvent::Heal { target, .. } => Some(target), _ => None }.and_then(|a| { let w = self.log.row_of_actor(a)?; let h = self.log.sides[a.pos.side.index()].mon(w)?.hp; Some((h.hp as f32 / h.max.max(1) as f32, w)) }); self.read.saw.event(e, at);
        match e {
            BattleEvent::Move { .. } => for s in 0..2 { let a = &self.log.sides[s].slots[0]; if let (Some(x), Some(y), Some(w)) = (before[s], a.last_move, a.row) && x != y { self.not[s][w as usize & 7] |= NOT_CHOICE } },
            BattleEvent::Upkeep => for s in 0..2 { let d = &self.log.sides[s]; if let Some((w, m)) = d.active(0) && !m.is_fainted() && m.hp.is_known() && m.hp.hp < m.hp.max && m.item == Item::Unknown && !d.slots[0].volatiles.has(PublicVolatiles::HEAL_BLOCK) { self.not[s][w as usize & 7] |= NOT_LEFTOVERS }
                let t = &self.log.sides[s].this_turn[0]; if let Some((w, m)) = self.log.sides[s].active(0) && !m.is_fainted() && t.action == TurnAction::Move && t.dealt[0] > 0 && m.item == Item::Unknown { self.not[s][w as usize & 7] |= NOT_ORB } },
            BattleEvent::ConditionDamage { target, condition: SideCondition::StealthRock | SideCondition::Spikes, .. } => if let Some(w) = self.log.row_of_actor(target) { self.not[target.pos.side.index()][w as usize & 7] |= NOT_BOOTS },
            BattleEvent::Damage { target, source: event::DamageSource::Move, .. } => if let Some(w) = self.log.row_of_actor(target) { let h = &mut self.hits[target.pos.side.index()][w as usize & 7]; *h = h.saturating_add(1) },
            BattleEvent::EffectStart { actor, effect: event::VolatileEffect::Substitute, .. } => self.sub[actor.pos.side.index()] = 0,
            BattleEvent::EffectActivate { actor, effect: event::VolatileEffect::Substitute, .. } => { let h = &mut self.sub[actor.pos.side.index()]; *h = h.saturating_add(1) }
            BattleEvent::ActivateEffect { effect: event::EffectName::Ability(ab::CUD_CHEW), .. } => self.chews = true,
            BattleEvent::ItemEnd { actor, item, note: event::ItemEndNote::Eat, .. } => { let i = actor.pos.side.index(); self.berry[i] = if std::mem::take(&mut self.chews) { None } else { self.log.row_of_actor(actor).map(|w| (self.log.turn, w, *item)) } }
            BattleEvent::Faint { actor } => self.fell[actor.pos.side.index()] = Some(self.log.turn), _ => {}
        }
    }
    /// Keeps track of what the foe chose. Before anyone moves, a switch is a choice; later it is something else's doing.
    fn note(&mut self, e: &BattleEvent) {
        let side = match e { BattleEvent::Terastallize { actor, .. } | BattleEvent::Cant { actor, .. } | BattleEvent::CantNoPp { actor, .. } | BattleEvent::Switch { actor, .. } => actor.pos.side, BattleEvent::Move { user, .. } => user.pos.side,
            BattleEvent::Turn { .. } => { let d = std::mem::take(&mut self.read.did); let w = std::mem::take(&mut self.read.saw); self.read.moved = false; if let Some(s) = self.read.start.take() { self.read.todo.push((s, d, w)) } return }
            BattleEvent::Upkeep => { for d in &mut self.read.did { d.over = true } return } _ => return };
        let d = &mut self.read.did[side.index()];
        match e {
            BattleEvent::Terastallize { .. } => d.mv = Some((Default::default(), true)),
            BattleEvent::Move { move_id, from, .. } => { if !d.over { if from.is_none() { d.mv = Some((*move_id, d.mv.is_some_and(|m| m.1))) } d.over = true } self.read.moved = true }
            BattleEvent::Cant { .. } | BattleEvent::CantNoPp { .. } => { d.over = true; self.read.moved = true }
            BattleEvent::Switch { actor, .. } => { if !self.read.moved && !d.over { d.to = self.log.row_of_actor(actor) } d.over = true }
            _ => {}
        }
    }
    pub fn request(&mut self, o: OwnOverlay) {
        self.team.observe(&o); self.own = o;
        if matches!(self.own.request, OwnRequest::Move) && !self.watch { let r = std::mem::take(&mut self.read); let st = self.story.take(); let c = Box::new(self.clone()); self.story = st; let of = |s: usize| { let d = &self.log.sides[s]; let w = d.slots[0].row.unwrap_or(0); (d.mon(w).map_or(0.0, |m| m.hp.hp as f32 / m.hp.max.max(1) as f32), w) }; let (x, y) = (of(0), of(1));
            self.read = Read { start: Some(c), did: Default::default(), moved: false, saw: crate::replay::Saw::start([x.0, y.0], [x.1, y.1]), ..r } }
    }
    pub fn view(&self) -> PlayerView<'_> { PlayerView::new(self.me, &self.log, &self.own).with_team(&self.team) }
    pub fn mine(&self) -> &PublicSide { self.log.side(self.me) }
    pub fn foe(&self) -> &PublicSide { self.log.side(self.me.foe()) }
}

type V = PublicVolatiles;
/// Volatiles that carry nothing but their being there.
const PLAIN: [(u64, u128); 23] = [(V::CURSE, Volatiles::CURSE), (V::TORMENT, Volatiles::TORMENT), (V::SALT_CURE, Volatiles::SALT_CURE), (V::IMPRISON, Volatiles::IMPRISON), (V::NO_RETREAT, Volatiles::NO_RETREAT),
    (V::SMACK_DOWN, Volatiles::SMACK_DOWN), (V::AQUA_RING, Volatiles::AQUA_RING), (V::INGRAIN, Volatiles::INGRAIN), (V::CHARGE, Volatiles::CHARGE), (V::FOCUS_ENERGY, Volatiles::FOCUS_ENERGY), (V::DRAGON_CHEER, Volatiles::DRAGON_CHEER),
    (V::TAR_SHOT, Volatiles::TAR_SHOT), (V::POWER_TRICK, Volatiles::POWER_TRICK), (V::POWER_SHIFT, Volatiles::POWER_SHIFT), (V::GLAIVE_RUSH, Volatiles::GLAIVE_RUSH), (V::ABILITY_SUPPRESSED, Volatiles::GASTRO_ACID),
    (V::FLASH_FIRE, Volatiles::FLASH_FIRE), (V::MINIMIZE, Volatiles::MINIMIZE), (V::DEFENSE_CURL, Volatiles::DEFENSE_CURL), (V::DESTINY_BOND, Volatiles::DESTINY_BOND), (V::LOCK_ON, Volatiles::LOCK_ON), (V::MUST_RECHARGE, Volatiles::MUST_RECHARGE), (V::ROOST, Volatiles::ROOST)];
const CHOICE: [ItemId; 3] = [it::CHOICE_BAND, it::CHOICE_SCARF, it::CHOICE_SPECS];

/// Dresses a Pokémon as another forme of its own.
fn forme(p: &mut PokemonState, f: &Format, s: SpeciesId, for_good: bool) {
    let d = f.dex.species(s); let mut st = p.stats;
    for k in Stat::ALL { if k != Stat::Hp { st[k] = pikapro::stats::calc_stat(k, d.base_stats[k], p.ivs[k], p.evs[k], p.level, p.nature) } }
    p.species = s; p.species_types = d.types; p.stats = st; if !p.terastallized { p.types = d.types }
    if for_good { p.base_species = s; p.base_types = d.types; p.set_stats = st }
    // the one forme in play that has HP of its own; what is missing stays missing
    if f.dex.species(s).base_species == sp::TERAPAGOS { let (x, y) = (p.stats[Stat::Hp], pikapro::stats::calc_stat(Stat::Hp, d.base_stats[Stat::Hp], p.ivs[Stat::Hp], p.evs[Stat::Hp], p.level, p.nature)); if x != y { p.hp = if p.hp == 0 { 0 } else { (p.hp as u32 * y as u32 / x.max(1) as u32).clamp(1, y as u32) as u16 }; p.stats[Stat::Hp] = y; p.set_stats[Stat::Hp] = y } }
}
/// Zacian and Zamazenta with their items are crowned from the start of the battle, on the bench as well.
fn crowned(p: &mut PokemonState, f: &Format) {
    use pikapro_data::gen9::moves as mv; let (s, m) = match (p.species, p.item) { (sp::ZACIAN, Some(it::RUSTED_SWORD)) => (sp::ZACIAN_CROWNED, mv::BEHEMOTH_BLADE), (sp::ZAMAZENTA, Some(it::RUSTED_SHIELD)) => (sp::ZAMAZENTA_CROWNED, mv::BEHEMOTH_BASH), _ => return };
    forme(p, f, s, true); if let Some(x) = p.moves.iter_mut().find(|x| x.id == mv::IRON_HEAD) { x.id = m; x.max_pp = 8; x.pp = 8 }
}
/// A foe's Pokémon from its guessed set and what the log said of it.
fn foe_mon(f: &Format, set: &RandomSet, id: u8, m: Option<&MonView>, r: &mut BattleRng) -> PokemonState {
    let mut p = Battle::pokemon(f, &set.to_set(), id); crowned(&mut p, f); let Some(m) = m else { return p };
    p.gender = m.gender;
    shown(&mut p, f, m);
    if m.hp.is_known() { let (h, x) = (m.hp.hp as u32, p.stats[Stat::Hp] as u32); p.hp = if m.is_fainted() || h == 0 { 0 } else if m.hp.max != 100 { (h * x / m.hp.max.max(1) as u32).clamp(1, x) as u16 } else if h >= 100 { x as u16 } else { ((2 * h - 1) * x / 200).clamp(1, x - 1) as u16 } }
    p.item = match m.item { Item::Unknown => set.item, Item::Known(i) => Some(i), Item::NoItem | Item::Gone { .. } => None };
    if let Some(a) = m.base_ability.known() { p.base_ability = a; p.set_ability = a; p.ability = a }
    if let Some(a) = m.ability.known() { p.ability = a }
    if let Some(t) = m.tera_type { p.tera_type = t }
    for s in p.moves.iter_mut() { if let Some(u) = m.revealed(s.id) { s.pp = s.max_pp.saturating_sub(u.pp_spent) } }
    status(&mut p, m, r); p
}
/// What the log shows of either side's Pokémon alike.
fn shown(p: &mut PokemonState, f: &Format, m: &MonView) {
    if m.flags.has(MonFlags::TERASTALLIZED) { p.terastallized = true; if let Some(t) = m.tera_type { p.tera_type = t } }
    if m.details_species != sp_details(p.base_species) && m.details_species != SpeciesId(0) && f.dex.species(m.details_species).base_species == f.dex.species(p.base_species).base_species { forme(p, f, m.details_species, true) }
    if let Some(t) = p.tera_types() { p.types = t }
    if let Item::Gone { item, how } = m.item { p.last_item = if matches!(how, ItemLoss::Consumed | ItemLoss::Eaten | ItemLoss::Flung) { item } else { None }; if how == ItemLoss::Eaten || item.is_some_and(|i| f.dex.item(i).is_berry) && how == ItemLoss::Consumed { p.ate_berry = true } }
    if m.is_revealed() { p.sword_boost = p.base_ability == ab::INTREPID_SWORD; p.shield_boost = p.base_ability == ab::DAUNTLESS_SHIELD; p.syrup_triggered = p.base_ability == ab::SUPERSWEET_SYRUP }
    if matches!(m.species, sp::MIMIKYU_BUSTED | sp::EISCUE_NOICE) { p.volatile_counters.ability_state.busted = true }
}
fn sp_details(s: SpeciesId) -> SpeciesId { pikapro_protocol::details_species(s) }
fn status(p: &mut PokemonState, m: &MonView, r: &mut BattleRng) {
    let n = m.status_turns; let rest = m.flags.has(MonFlags::SLEEP_FROM_REST);
    p.status = match m.status { _ if p.hp == 0 => Status::None, StatusKind::None => Status::None, StatusKind::Burn => Status::Burn, StatusKind::Freeze => Status::Freeze { turns: 0 }, StatusKind::Paralysis => Status::Paralysis, StatusKind::Poison => Status::Poison,
        StatusKind::Toxic => Status::Toxic { counter: n.min(15) },
        // two to four checks, the one that wakes it included
        StatusKind::Sleep => { let lo = (n + 1).max(2); Status::Sleep { turns: if rest { 3u8.saturating_sub(n).max(1) } else if lo >= 4 { (4u8.saturating_sub(n)).max(1) } else { lo + r.random((5 - lo) as u32) as u8 - n } } } };
    p.sleep_source_ally = rest;
}
/// The one on the field: stages, volatiles and their counters.
fn active(p: &mut PokemonState, k: &Known, s: SideId, a: &ActiveView, m: &MonView, f: &Format, turn: bool, r: &mut BattleRng) {
    let side = k.log.side(s); let v = a.volatiles; let n = &a.counters; let b = &a.boosts; let foe = (s.foe(), 0u8);
    if m.species != p.species && a.transformed.is_none() && f.dex.species(m.species).base_species == f.dex.species(p.base_species).base_species { forme(p, f, m.species, false) }
    p.boosts = Boosts { atk: b[0], def: b[1], spa: b[2], spd: b[3], spe: b[4], accuracy: b[5], evasion: b[6] };
    p.active_turns = a.turns_active as u16; p.last_move = a.last_move; p.active_move_actions = a.turns_active.saturating_sub(1) + a.moved_this_turn as u8;
    p.last_move_target_loc = if a.last_move.is_some() { 1 } else { 0 };
    for (x, y) in PLAIN { if v.has(x) { p.volatiles.set(y) } }
    let c = &mut p.volatile_counters; let vs = &mut p.volatiles;
    c.settled = a.turns_active > 0; if v.has(V::MUST_RECHARGE) { c.must_recharge = 1 }
    if v.has(V::LOCK_ON) { c.lock_on = Some(foe); c.lock_on_turns = 2u8.saturating_sub(n.lock_on_turns).max(1) }
    if v.has(V::SUBSTITUTE) { vs.set(Volatiles::SUBSTITUTE); c.substitute_hp_halves = (p.stats[Stat::Hp] / 4).max(1) * 2;
        // each hit it stood took some of it, nobody is told how much
        for _ in 0..k.sub[s.index()].min(4) { c.substitute_hp_halves = (c.substitute_hp_halves as u32 * (10 + r.random(81)) / 100).max(1) as u16 } }
    if p.ability == ab::CUD_CHEW && let Some((t, w, i)) = k.berry[s.index()] && a.row == Some(w) && f.dex.item(i).is_berry { let n = if t == k.log.turn { if k.over { 1 } else { 2 } } else if t + 1 == k.log.turn && !k.over { 1 } else { 0 }; if n > 0 { c.ability_state.cud_chew_berry = Some(i); c.ability_state.cud_chew_counter = n } }
    if v.has(V::CONFUSION) { vs.set(Volatiles::CONFUSION); let d = n.confusion_checks; let lo = (d + 1).max(2); c.confusion = if lo >= 5 { 1 } else { lo + r.random((6 - lo) as u32) as u8 - d } }
    let left = |all: u8, gone: u8| all.saturating_sub(gone).max(1);
    if v.has(V::TAUNT) { vs.set(Volatiles::TAUNT); c.taunt = left(3 + n.taunt_long as u8, n.taunt_turns) }
    if let (true, Some(e)) = (v.has(V::ENCORE), a.encore_move) { vs.set(Volatiles::ENCORE); c.encore = left(3 + n.encore_long as u8, n.encore_turns); c.encore_move = e }
    if let (true, Some(e)) = (v.has(V::DISABLE), a.disabled_move) { vs.set(Volatiles::DISABLE); c.disable = left(5 - n.disable_short as u8, n.disable_turns); c.disable_move = e }
    if v.has(V::LEECH_SEED) { vs.set(Volatiles::LEECH_SEED); c.leech_seed_slot = Position::new(s.foe(), 0) }
    if v.has(V::YAWN) { vs.set(Volatiles::YAWN); c.yawn = left(2, n.yawn_turns); c.yawn_source = Position::new(s.foe(), 0) }
    if v.has(V::PERISH_SONG) { vs.set(Volatiles::PERISH_SONG); c.perish_song = n.perish.max(1) }
    let foe_id = |t: Option<u8>| t.unwrap_or(0);
    let fid = foe_id(k.log.side(s.foe()).slots[0].row.map(|w| id_of(k, s.foe(), w)));
    if v.has(V::ATTRACT) { vs.set(Volatiles::ATTRACT); c.attract_by = (s.foe(), fid) }
    if v.has(V::SYRUP_BOMB) { vs.set(Volatiles::SYRUP_BOMB); c.syrup_bomb = left(4, n.syrup_bomb_turns); c.syrup_bomb_by = (s.foe(), fid) }
    if v.has(V::THROAT_CHOP) { vs.set(Volatiles::THROAT_CHOP); c.throat_chop = left(2, n.throat_chop_turns) }
    if v.has(V::HEAL_BLOCK) { vs.set(Volatiles::HEAL_BLOCK); c.heal_block = left(2, n.heal_block_turns) }
    if v.has(V::MAGNET_RISE) { vs.set(Volatiles::MAGNET_RISE); c.magnet_rise = left(5, n.magnet_rise_turns) }
    if v.has(V::TRAPPED) { if a.octolocked { vs.set(Volatiles::OCTOLOCK); c.octolock_by = (s.foe(), fid) } else { vs.set(Volatiles::TRAPPED); c.trapped_by = if v.has(V::NO_RETREAT) { (SideId::P1, u8::MAX) } else { (s.foe(), fid) } } }
    if let (true, Some((ts, tw, mv))) = (v.has(V::PARTIALLY_TRAPPED), a.partial_trap) {
        vs.set(Volatiles::PARTIALLY_TRAPPED); c.partially_trapped_move = mv; c.partially_trapped_by = (ts, id_of(k, ts, tw)); c.bound_divisor = 8;
        // four or five more ends of turn, the first at once
        let t = n.partial_trap_turns; let lo = 5u8.max(t + 1); c.partially_trapped = if lo >= 6 { 6u8.saturating_sub(t).max(1) } else { lo + r.random(2) as u8 - t };
    }
    if v.has(V::STOCKPILE) { vs.set(Volatiles::STOCKPILE); c.stockpile_layers = n.stockpile; c.stockpile_def = -(n.stockpile as i8); c.stockpile_spd = -(n.stockpile as i8) }
    if v.has(V::UPROAR) { vs.set(Volatiles::UPROAR); c.uproar = left(3, n.uproar_turns) }
    if n.protect_chain > 0 { vs.set(Volatiles::STALL); p.protect_counter = n.protect_chain; p.stall_turns = 1 }
    if let Some(t) = a.types { c.types = Some(t); if !p.terastallized { p.types = t } if matches!(p.ability, ab::PROTEAN | ab::LIBERO) { c.ability_state.type_changed = true } }
    if let Some(t) = a.added_type { c.added_type = Some(t); if !p.terastallized && p.types.secondary.is_none() { p.types = TypeSet::dual(p.types.primary, t) } }
    if let (true, Some(l)) = (v.has(V::CHARGING), a.locked_move) { vs.set(Volatiles::TWO_TURN_MOVE); vs.set(Volatiles::CHARGING); c.two_turn = 1; c.charging = 1; c.charge_move = l; c.charge_target_loc = 1 }
    else if s == k.me && !k.watch && turn { if let Some(OwnActive { moves: OwnMoves::Locked(l), .. }) = k.own.active[0] { lock(vs, c, l, n.locked_turns, r) } }
    else if let (true, Some(l)) = (v.has(V::LOCKED_MOVE), a.locked_move) { lock(vs, c, l, n.locked_turns, r) }
    else if let Some(l) = a.last_move { let d = f.dex.move_(l); if turn && RAMPAGE.contains(&d.name) && !v.has(V::CONFUSION) && side.last_turn[0].outcome == MoveOutcome::Hit && side.last_turn[0].move_id == Some(l) { lock(vs, c, l, 0, r) } }
    if v.has(V::PARADOX_BOOST) { if let Some(t) = a.boosted_stat { vs.set(if p.ability == ab::QUARK_DRIVE { Volatiles::QUARK_DRIVE } else { Volatiles::PROTOSYNTHESIS }); c.paradox_stat = t as u8; c.paradox_booster = gone(m.item) == Some(it::BOOSTER_ENERGY) && gone(side.entered[0].item) != Some(it::BOOSTER_ENERGY) } }
    if v.has(V::SLOW_START) { c.ability_state.slow_start = left(5, n.slow_start_turns) }
    c.ability_state.fallen = n.fallen;
    if p.ability == ab::UNBURDEN && p.item.is_none() && !matches!(side.entered[0].item, Item::Gone { .. } | Item::NoItem) { vs.set(Volatiles::UNBURDEN) }
    if p.ability == ab::TRUANT && turn && side.last_turn[0].action == TurnAction::Move { vs.set(Volatiles::TRUANT) }
    if p.item.is_some_and(|i| CHOICE.contains(&i)) && let Some(l) = a.choice_move && !a.item_received { vs.set(Volatiles::CHOICE_LOCK); c.choice_lock = l }
    if p.ability == ab::GORILLA_TACTICS { c.ability_state.choice_lock = a.choice_move }
    let res = |t: &TurnRecord| match (t.action, t.outcome) { (TurnAction::Move, MoveOutcome::Hit) => MoveResult::Succeeded, (TurnAction::Move, _) | (TurnAction::Cant, _) => MoveResult::Failed, _ => MoveResult::Undefined };
    c.move_last_turn = res(&side.last_turn[0]); c.move_this_turn = res(&side.this_turn[0]);
    c.item_state.booster_started = p.item == Some(it::BOOSTER_ENERGY);
    if p.terastallized && (ab::EMBODY_ASPECT_CORNERSTONE..=ab::EMBODY_ASPECT_WELLSPRING).contains(&p.ability) { c.ability_state.embodied = true }
}
const RAMPAGE: [&str; 4] = ["Outrage", "Petal Dance", "Thrash", "Raging Fury"];
fn lock(vs: &mut Volatiles, c: &mut VolatileCounters, l: MoveId, gone: u8, r: &mut BattleRng) {
    vs.set(Volatiles::LOCKED_MOVE); c.locked_move_id = l; c.locked_move = 1;
    // two or three turns in all
    c.locked_true_duration = if gone >= 1 { 1 } else { 1 + r.random(2) as u8 };
}
fn gone(i: Item) -> Option<ItemId> { if let Item::Gone { item, .. } = i { item } else { None } }
/// The id a world gives to the Pokémon of a side's row: our own keep theirs, the foe's are numbered as they appeared.
fn id_of(k: &Known, s: SideId, row: u8) -> u8 { if s == k.me && !k.watch { k.view().own_id_of_row(row).unwrap_or(0) } else { row } }

fn own_mon(k: &Known, f: &Format, o: &OwnMon, r: &mut BattleRng) -> PokemonState {
    let t = k.team.get(o.id).copied().unwrap_or_default(); let row = k.view().own_row(o.id); let m = row.and_then(|w| k.mine().mon(w));
    // the set, as far as its stats show it
    let known = t.stats[0] > 0; let st = if known { t.stats } else { [o.max_hp, o.stats[0], o.stats[1], o.stats[2], o.stats[3], o.stats[4]] };
    let base = match (if known { t.species } else { o.species }, o.item) { (sp::ZACIAN, Some(it::RUSTED_SWORD)) => sp::ZACIAN_CROWNED, (sp::ZAMAZENTA, Some(it::RUSTED_SHIELD)) => sp::ZAMAZENTA_CROWNED, (s, _) => s }; let d = f.dex.species(base);
    let (mut evs, mut ivs) = (Stats::splat(85u8), Stats::splat(31u8));
    for (i, s) in Stat::ALL.into_iter().enumerate() { if s != Stat::Hp && st[i] == pikapro::stats::calc_stat(s, d.base_stats[s], 0, 0, o.level, Nature::default()) { evs[s] = 0; ivs[s] = 0 } }
    while evs[Stat::Hp] >= 4 && pikapro::stats::calc_stat(Stat::Hp, d.base_stats[Stat::Hp], 31, evs[Stat::Hp], o.level, Nature::default()) > o.max_hp { evs[Stat::Hp] -= 4 }
    let moves: Vec<MoveId> = if t.moves.is_empty() { o.moves.iter().copied().collect() } else { t.moves.iter().copied().collect() };
    let mut set = PokemonSet::new(base).with_level(o.level).with_ability(o.base_ability).with_nature(Nature::default()).with_investment(Investment::Evs { evs, ivs }).with_moves(&moves).with_tera_type(o.tera_type).with_gender(o.gender);
    set.item = o.item; let mut p = Battle::pokemon(f, &set, o.id);
    if let Some(m) = m { shown(&mut p, f, m) }
    if o.terastallized.is_some() { p.terastallized = true; p.types = p.tera_types().unwrap_or(p.types) }
    for (i, s) in p.moves.iter_mut().enumerate() { let n = m.and_then(|m| m.revealed(s.id)).map_or(s.max_pp, |u| s.max_pp.saturating_sub(u.pp_spent)); s.pp = n.min(t.last_pp(i).unwrap_or(n)) }
    p.ability = if o.active { o.ability } else { o.base_ability }; p.item = o.item; p.hp = o.hp; p.stats[Stat::Hp] = o.max_hp; p.set_stats[Stat::Hp] = o.max_hp;
    // its status as the request has it (the log may show a disguise in its place)
    let mut m = m.copied().unwrap_or_default(); if m.status != o.status { m.status = o.status; m.status_turns = 0; m.flags.set(MonFlags::SLEEP_FROM_REST, false) }
    status(&mut p, &m, r);
    p
}
fn hazards(c: &mut SideConditions, s: &PublicSide, turn: u16, clay: impl Fn(u8) -> bool) {
    use SideCondition as C; let on = |x: C| s.condition(x);
    for x in C::ALL { let q = on(x); if q.layers == 0 { continue; } c.order.push(x);
        let clay = match s.screen_setter_item(x) { Item::Known(i) => i == it::LIGHT_CLAY, Item::Unknown => s.screen_setter(x).is_some_and(&clay), _ => false }; let left = |all: u8| all.saturating_sub(q.turns).max(1); let screen = if clay || q.turns >= 5 { left(8) } else { left(5) };
        match x { C::Reflect => c.reflect = screen, C::LightScreen => c.light_screen = screen, C::AuroraVeil => c.aurora_veil = screen, C::Tailwind => c.tailwind = left(4), C::Safeguard => c.safeguard = left(5), C::Mist => c.mist = left(5),
            C::StealthRock => c.stealth_rock = 1, C::Spikes => c.spikes = q.layers, C::ToxicSpikes => c.toxic_spikes = q.layers, C::StickyWeb => c.sticky_web = 1, C::FirePledge => c.fire_pledge = left(4), C::GrassPledge => c.grass_pledge = left(4), C::WaterPledge => c.water_pledge = left(4), _ => { c.order.pop(); } }
    }
    let w = &s.slot_conditions[0]; let o = &mut c.slots[0];
    if let Some(n) = w.wish { o.order.push(SlotCondition::Wish); o.wish = Wish { starting_turn: turn.saturating_sub(n as u16 + 1), hp: 0, wisher: SpeciesId(0), wisher_id: 0 } }
    if w.healing_wish { o.order.push(SlotCondition::HealingWish) } if w.lunar_dance { o.order.push(SlotCondition::LunarDance) }
}
/// A Pokémon on the bench as the log last saw it, when it left: Regenerator has given it a third of its HP since, which the log shows only on its return.
fn rested(p: &mut PokemonState) { let x = p.stats[Stat::Hp]; if p.hp > 0 && p.base_ability == ab::REGENERATOR { p.hp = (p.hp + x / 3).min(x) } }
/// A full battle that agrees with what the player knows. `foe`: the sets of the foe's Pokémon in the order they appeared, then of
/// those not seen yet. `reply`: in the middle of a turn, the foe's move still to come. `base`: any battle of the format.
pub fn world(k: &Known, foe: &[RandomSet], reply: Option<SlotAction>, base: &Battle, seed: u64) -> Battle { both(k, &[], foe, reply, base, seed) }
/// The same for a game only watched, with a guess for each side.
pub fn both(k: &Known, mine: &[RandomSet], foe: &[RandomSet], reply: Option<SlotAction>, base: &Battle, seed: u64) -> Battle {
    let f = base.format(); let mut r = BattleRng::new(Seed::fast(seed)); let mut st = BattleState { turn: k.log.turn.max(1), ..Default::default() }; let force = matches!(k.own.request, OwnRequest::ForceSwitch { .. }); let turn = !force;
    // own side, in the order of the request
    let me = k.me.index(); let (pm, pf) = (k.mine(), k.foe());
    for o in k.own.mons.iter() { st.sides[me].team.push(own_mon(k, f, o, &mut r)) }
    let list = |sets: &[RandomSet], side: &PublicSide, r: &mut BattleRng| -> Vec<PokemonState> { let mut o: Vec<usize> = (0..sets.len()).collect(); if let Some(a) = side.slots[0].row { o.swap(0, a as usize) } o.into_iter().map(|i| { let mut p = foe_mon(f, &sets[i], i as u8, side.mon(i as u8), r); if side.slots[0].row != Some(i as u8) { rested(&mut p) } p }).collect() };
    if k.watch { for p in list(mine, pm, &mut r) { st.sides[me].team.push(p) } }
    // the foe's: who is out stands first
    for p in list(foe, pf, &mut r) { st.sides[1 - me].team.push(p) }
    for (s, side) in [(k.me, pm), (k.me.foe(), pf)] {
        let out = &mut st.sides[s.index()]; let slot = &side.slots[0];
        if let Some(m) = slot.row.and_then(|w| side.mon(w)) && !m.is_fainted() && out.team[0].hp > 0 { out.active[0] = Some(0); active(&mut out.team[0], k, s, slot, m, f, turn, &mut r) }
        if s == k.me && !k.watch && out.active[0].is_some() && let Some(w) = slot.row { let id = id_of(k, s, w); if out.team[0].ability == ab::ILLUSION && out.team[0].id != id { out.team[0].illusion = Some(id) } }
        let its: Vec<(u8, Option<ItemId>)> = out.team.iter().map(|p| (p.id, p.item)).collect(); hazards(&mut out.conditions, side, st.turn, |w| { let id = id_of(k, s, w); its.contains(&(id, Some(it::LIGHT_CLAY))) || side.mon(w).is_some_and(|m| gone(m.item) == Some(it::LIGHT_CLAY)) }); out.fainted_this_turn = force && k.fell[s.index()] == Some(k.log.turn); out.fainted_last_turn = k.fell[s.index()].is_some_and(|t| t + 1 == k.log.turn); out.total_fainted = side.fainted; if side.tera_used { out.gimmicks_used.insert(Gimmick::Terastallize) }
        if let Some(mv) = side.future[0].move_id { out.future_moves[0] = Some(FutureMove { move_id: mv, source_side: s.foe(), source_id: 0, ending_turn: (st.turn + 1 + k.over as u16).saturating_sub(side.future[0].turns as u16) }); out.conditions.slots[0].order.push(SlotCondition::FutureMove) }
        for (i, p) in out.team.iter_mut().enumerate() { let w = if s == k.me && !k.watch { k.view().own_row(p.id) } else { Some(p.id) }; if let Some(w) = w { p.record.times_attacked = k.hits[s.index()][w as usize & 7] } p.volatile_counters.ability_order = i as u16 * 2 + 1; p.volatile_counters.item_order = i as u16 * 2 + 2 }
    }
    // the exact figures of our own Pokémon on the field
    if let Some(o) = k.own.mons.iter().next() && o.active && st.sides[me].active[0].is_some() && pm.slots[0].transformed.is_none() { let p = &mut st.sides[me].team[0]; for (i, s) in [Stat::Atk, Stat::Def, Stat::SpA, Stat::SpD, Stat::Spe].into_iter().enumerate() { if !pm.slots[0].volatiles.has(V::POWER_TRICK) { p.stats[s] = o.stats[i] } } }
    for s in 0..2 { let side = [&k.log.sides[0], &k.log.sides[1]][s]; if let Some(t) = side.slots[0].transformed && st.sides[s].active[0].is_some() && st.sides[1 - s].team.iter().any(|p| p.base_species == t.species || p.species == t.species) { transform(&mut st, s, t.species, &side.slots[0].copied_moves) } }
    // our own transformed Pokémon has the moves our request names, whatever we guess of the one it copied
    if !k.watch && pm.slots[0].transformed.is_some() && st.sides[me].active[0].is_some() && let Some(OwnActive { moves: OwnMoves::Moves(m), .. }) = k.own.active[0] && m.len() == st.sides[me].team[0].moves.len() { for (x, y) in st.sides[me].team[0].moves.iter_mut().zip(m.iter()) { x.id = y.id; x.pp = y.pp; x.max_pp = y.max_pp } }
    // half the wisher's HP: the one out is the likeliest to have made it
    for s in 0..2 { let h = st.sides[s].team[0].stats[Stat::Hp] / 2; let (sp, id) = (st.sides[s].team[0].species, st.sides[s].team[0].id); let pending = pwish(&k.log.sides[s]); let w = &mut st.sides[s].conditions.slots[0].wish; if pending { w.hp = h; w.wisher = sp; w.wisher_id = id } }
    let g = &k.log.field; let mut fs = st.field; let x = &mut fs; let left = |all: u8, gone: u8| all.saturating_sub(gone).max(1); let holds = |w: Option<(SideId, u8)>| w.and_then(|(s, w)| { let id = id_of(k, s, w); st.sides[s.index()].team.iter().find(|p| p.id == id).and_then(|p| p.item) }); let rock = |i: Item, w: Option<(SideId, u8)>, a: &[ItemId]| match i { Item::Known(i) => a.contains(&i), Item::Unknown => holds(w).is_some_and(|i| a.contains(&i)), _ => false };
    x.weather = g.weather; if g.weather.is_some_and(|w| !matches!(w, Weather::HarshSun | Weather::HeavyRain | Weather::StrongWinds)) { x.weather_turns = left(if g.weather_turns >= 5 || rock(g.weather_setter_item, g.weather_setter, match g.weather { Some(Weather::Sun) => &[it::HEAT_ROCK], Some(Weather::Rain) => &[it::DAMP_ROCK], Some(Weather::Sand) => &[it::SMOOTH_ROCK], _ => &[it::ICY_ROCK] }) { 8 } else { 5 }, g.weather_turns) }
    x.weather_source = g.weather_setter.map(|(s, w)| (s, id_of(k, s, w)));
    x.terrain = g.terrain; if g.terrain.is_some() { x.terrain_turns = left(if g.terrain_turns >= 5 || rock(g.terrain_setter_item, g.terrain_setter, &[it::TERRAIN_EXTENDER]) { 8 } else { 5 }, g.terrain_turns) }
    if let Some(n) = g.trick_room { x.trick_room_turns = left(5, n); x.pseudo_order.push(PseudoWeather::TrickRoom) }
    if let Some(n) = g.gravity { x.gravity_turns = left(5, n); x.pseudo_order.push(PseudoWeather::Gravity) }
    if let Some(n) = g.magic_room { x.magic_room_turns = left(5, n); x.pseudo_order.push(PseudoWeather::MagicRoom) }
    if let Some(n) = g.wonder_room { x.wonder_room_turns = left(5, n); x.pseudo_order.push(PseudoWeather::WonderRoom) }
    st.field = fs;
    // who is asked for what
    let mut b = base.clone(); let mut q = [Request::Move; 2]; let sw = Request::ForceSwitch { slots: { let mut s = [false; MAX_ACTIVE]; s[0] = true; s } };
    if force {
        q[me] = sw; let down = pf.slots[0].row.and_then(|w| pf.mon(w)).is_some_and(|m| m.is_fainted()); q[1 - me] = if k.over && down && pf.standing() > 0 { sw } else { Request::Wait };
        let mut rest = [None; 2]; if !k.over { rest[1 - me] = reply }
        if k.own.mons.iter().any(|m| m.reviving) { st.sides[me].conditions.slots[0].order.push(SlotCondition::RevivalBlessing); st.sides[me].team[0].switch_flag = SwitchFlag::True } else
        if st.sides[me].active[0].is_some() { st.sides[me].team[0].skip_before_switch_out = true }
        for s in 0..2 { if q[s] == sw && st.sides[s].active[0].is_none() { st.sides[s].team[0].switch_flag = SwitchFlag::Fainted } }
        b.set_up_mid(st, q, k.last_move, Seed::fast(crate::mix(seed)), rest, !k.over);
    } else { b.set_up(st, q, k.last_move, Seed::fast(crate::mix(seed))); b.settle() }
    b
}
/// Puts a side's Pokémon on the field into the other's form.
fn transform(st: &mut BattleState, s: usize, into: SpeciesId, seen: &[MoveId]) {
    let _ = seen; let t = *st.sides[1 - s].team.iter().find(|p| p.species == into || p.base_species == into).unwrap(); let p = &mut st.sides[s].team[0];
    p.volatile_counters.transform = Some(TransformBase { species: p.species, own_species: p.base_species, moves: p.moves, stats: p.stats, types: p.types, base_types: p.base_types });
    p.volatiles.set(Volatiles::TRANSFORMED); let hp = p.stats[Stat::Hp]; p.species = t.species; p.species_types = t.species_types; if !p.terastallized { p.types = t.species_types } p.stats = t.stats; p.stats[Stat::Hp] = hp; p.ability = t.ability;
    p.moves = t.moves; for m in p.moves.iter_mut() { m.max_pp = m.max_pp.min(5); m.pp = m.max_pp; m.disabled = false }
}
fn pwish(s: &PublicSide) -> bool { s.slot_conditions[0].wish.is_some() }
