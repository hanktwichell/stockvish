//! Reading a turn gone by: it is played again in the simulator with each set the foe's Pokemon may have, both sides choosing what they chose, and a set is
//! as likely as it makes what was seen: how much each side's first move did, and who moved first. All rules of the game count (items, abilities, fields).
use crate::{guess::*, mix, world::*};
use pikapro::*;
use pikapro_teams::random_battle::RandomSet;
use std::sync::LazyLock;

/// What was seen of one turn's first moves. HP as shares of the full.
#[derive(Clone, Copy, Default, Debug)]
pub struct Saw { /// The side that moved first, if both used a move of their own.
    pub first: Option<usize>, /// By side hit: what the other side's first move did.
    pub hit: [Option<Hit>; 2], hp: [f32; 2], out: [u8; 2], now: Option<usize>, moved: [bool; 2], shut: bool }
#[derive(Clone, Copy, Default, Debug, PartialEq)]
pub struct Hit { /// Whom, by row, and whose move, by row.
    pub on: u8, pub by: u8, pub from: f32, pub to: f32, pub times: u8, pub crits: u8 }
impl Saw {
    pub fn start(hp: [f32; 2], out: [u8; 2]) -> Saw { Saw { hp, out, ..Saw::default() } }
    /// `at`: the HP of the one an event tells of, after it, and its row.
    pub fn event(&mut self, e: &BattleEvent, at: Option<(f32, u8)>) {
        match e {
            BattleEvent::Move { user, from, .. } => { let s = user.pos.side.index(); self.now = None;
                if from.is_none() && !self.moved[s] && !self.shut { self.moved[s] = true; if self.first.is_none() { self.first = Some(s) } self.now = Some(s) } }
            BattleEvent::Upkeep => { self.now = None; self.shut = true }
            BattleEvent::Switch { actor, .. } | BattleEvent::Drag { actor, .. } => if let Some((h, r)) = at { let s = actor.pos.side.index(); self.hp[s] = h; self.out[s] = r; if self.now.is_some() { self.now = None } }
            BattleEvent::Crit { target } => { let t = target.pos.side.index(); if self.now == Some(1 - t) { let (on, by, from) = (self.out[t], self.out[1 - t], self.hp[t]); self.hit[t].get_or_insert(Hit { on, by, from, to: from, times: 0, crits: 0 }).crits += 1 } }
            BattleEvent::Damage { target, source, .. } => if let Some((h, _)) = at { let t = target.pos.side.index();
                if self.now == Some(1 - t) && matches!(source, event::DamageSource::Move) { let (on, by, from) = (self.out[t], self.out[1 - t], self.hp[t]); let x = self.hit[t].get_or_insert(Hit { on, by, from, to: from, times: 0, crits: 0 }); x.to = h; x.times += 1 } self.hp[t] = h }
            BattleEvent::Heal { target, .. } => if let Some((h, _)) = at { self.hp[target.pos.side.index()] = h },
            _ => {}
        }
    }
    /// Who moved first, if both did.
    pub fn order(&self) -> Option<usize> { self.first.filter(|_| self.moved == [true; 2]) }
}
static LOUD: LazyLock<Battle> = LazyLock::new(|| Battle::new(Format::gen9_random_battle(), [1, 2].map(|s| pikapro_teams::random_battle::to_team(&crate::deal(s))), BattleOptions::new(Seed::fast(3))).unwrap());
const TIMES: u64 = 12;
/// What a side chose, in this world: `row` tells a Pokemon of the world by its place in the log.
pub fn chose(b: &Battle, s: SideId, d: &Did, row: impl Fn(u8) -> Option<u8>) -> Option<SlotAction> {
    let l = *b.legal_actions(s); if l.is_waiting() { return None } let t = &b.state().side(s).team;
    l.slot(0).iter().copied().find(|a| match (d.to, *a) { (Some(y), SlotAction::Switch(i)) => row(t[i as usize].id) == Some(y), (None, SlotAction::Move { index, gimmick, .. }) => d.mv.is_some_and(|m| t[0].moves.get(index as usize).is_some_and(|x| x.id == m.0) && gimmick.is_some() == m.1), _ => false })
}
/// The turn once more from this world: what is seen of it.
fn again(b: &Battle, c: [SlotAction; 2], me: usize, own: &dyn Fn(u8) -> Option<u8>, seed: u64) -> Option<Saw> {
    let mut b = b.fork(Seed::fast(seed)); drop(b.drain_events());
    let row = |s: usize, id: u8| if s == me { own(id).unwrap_or(id) } else { id };
    let of = |s: SideId| { let p = &b.state().side(s).team[0]; (p.hp as f32 / p.stats[pikapro_data::Stat::Hp].max(1) as f32, row(s.index(), p.id)) }; let [x, y] = SideId::BOTH.map(of);
    let mut w = Saw::start([x.0, y.0], [x.1, y.1]); for s in SideId::BOTH { b.submit(s, Choice::single(c[s.index()])).ok()?; }
    for e in b.drain_events() {
        let at = match e { BattleEvent::Switch { actor, hp, max_hp, .. } | BattleEvent::Drag { actor, hp, max_hp, .. } => Some((actor, hp, max_hp)), BattleEvent::Damage { target, hp, max_hp, .. } | BattleEvent::Heal { target, hp, max_hp, .. } => Some((target, hp, max_hp)), _ => None };
        w.event(&e, at.map(|(a, h, m)| (h as f32 / m.max(1) as f32, row(a.pos.side.index(), a.id)))); if w.shut { break }
    }
    Some(w)
}
/// The logarithm of how likely these replays make what was seen.
fn like(saw: &Saw, r: &[Saw], foe: usize, who: u8) -> f32 {
    let mut l = 0.0; let n = r.len() as f32;
    if let Some(f) = saw.order() { let both: Vec<_> = r.iter().filter_map(|x| x.order()).collect(); if !both.is_empty() { let k = both.iter().filter(|x| **x == f).count() as f32 / both.len() as f32; l += (0.03 + 0.94 * k).ln() } }
    for t in 0..2 {
        let Some(h) = saw.hit[t] else { continue }; if h.times == 0 || (if t == foe { h.on } else { h.by }) != who { continue }
        let same: Vec<Hit> = r.iter().filter_map(|x| x.hit[t]).filter(|x| x.on == h.on && x.by == h.by).collect();
        // it never lands with this set, though it did: something the set forbids, or bad luck twelve times
        if same.is_empty() { if n >= TIMES as f32 { l += 0.05f32.ln() } continue }
        let same: Vec<f32> = same.iter().filter(|x| x.crits == h.crits && (x.times == h.times || x.to <= 0.0)).map(|x| x.from - x.to.max(0.0)).collect(); if same.len() < 4 { continue }
        let m = same.len() as f32; let d = h.from - h.to.max(0.0);
        // a knock-out: the share that knock out; else how thick the damages lie about the one seen (its rolls are 15% wide, HP shown in percent)
        l += if h.to <= 0.0 { (0.05 + 0.9 * same.iter().filter(|x| **x >= h.from - 0.011).count() as f32 / m).ln() }
        else { let w = (0.045 * d).max(0.008); let k = same.iter().filter(|x| **x < h.from - 1e-4).map(|x| (-0.5 * ((d - x) / w).powi(2)).exp()).sum::<f32>() / (m * w * 2.507); (0.9 * k + 0.1 / h.from.max(0.05)).ln() };
    }
    l
}
/// For the turn that began at `was`: by row, the sets its Pokemon may have (`Guess::rows` of what is known now) and the logarithm of their odds by what was seen.
pub fn weigh(k: &Known, was: &Known, did: &[Did; 2], saw: &Saw, seed: u64) -> Option<(u8, Vec<(u32, f32)>)> {
    let p = pool(); let (me, foe) = (k.me, k.me.foe()); let f = foe.index();
    if saw.hit == [None, None] && saw.order().is_none() || was.log.sides.iter().any(|s| s.slots[0].transformed.is_some()) { return None }
    let who = did[f].to.or(was.foe().slots[0].row)?; if did.iter().any(|d| d.to.is_none() && d.mv.is_none_or(|m| m.0 == Default::default())) { return None }
    let now = Guess::new(k); if now.left().get(who as usize).is_none_or(|n| *n < 2) { return None } let mut r = BattleRng::new(Seed::fast(mix(seed ^ 0x5a3))); let mut sets = now.draw(k, &mut r);
    let tera = k.foe().mons.get(who as usize).is_some_and(|m| m.flags.has(pikapro_view::MonFlags::TERASTALLIZED)); let own = |id: u8| k.view().own_row(id);
    // sets that differ in what a turn does not show are played once
    let mut done: Vec<(RandomSet, f32)> = vec![]; let mut out: Vec<(u32, f32)> = vec![];
    for x in &now.rows[who as usize] {
        let c = p.class[x.0 as usize][x.1 as usize]; if out.iter().any(|o| o.0 == c) { continue } let s = &p.teams[x.0 as usize][x.1 as usize];
        let l = match done.iter().find(|(o, _)| o.species == s.species && o.item == s.item && o.ability == s.ability && o.evs == s.evs && o.ivs == s.ivs && (!tera || o.tera_type == s.tera_type)) { Some(d) => d.1, None => {
            sets[who as usize] = s.clone(); let b = world(was, &sets, None, &LOUD, seed);
            let l = match (chose(&b, me, &did[1 - f], own), chose(&b, foe, &did[f], Some)) { (Some(x), Some(y)) => { let c = if f == 1 { [x, y] } else { [y, x] }; let r: Vec<Saw> = (0..TIMES).filter_map(|i| again(&b, c, me.index(), &own, mix(seed ^ i << 8))).collect(); like(saw, &r, f, who) } _ => f32::NAN };
            done.push((s.clone(), l)); l } };
        out.push((c, l));
    }
    // a world that does not offer what was chosen says nothing of the set
    let known: Vec<f32> = out.iter().map(|x| x.1).filter(|x| x.is_finite()).collect(); if known.is_empty() { return None } let mean = known.iter().sum::<f32>() / known.len() as f32; for o in &mut out { if !o.1.is_finite() { o.1 = mean } }
    Some((who, out))
}
