//! A position of the referee (engine/'s simulator) as Tyranitar's `Battle`, and Tyranitar's answer as the referee's choice.
use tyranitar::battle as tb;
use tyranitar::dex as td;
use vgc::dex::{dex, Status};
use vgc::sim::choice::SlotChoice;
use vgc::state::{self as vs, Pos, ProtectKind, RequestKind};

fn at(b: &vs::Battle, src: Option<(u8, u8)>) -> Option<u8> {
    let (s, i) = src?;
    (0..2).find(|&k| b.sides[s as usize].active[k] == i && b.sides[s as usize].mons[i as usize].alive()).map(|k| s * 2 + k as u8)
}
fn weather(w: vs::Weather) -> tb::Weather {
    match w { vs::Weather::None => tb::Weather::None, vs::Weather::Sun => tb::Weather::Sun, vs::Weather::Rain => tb::Weather::Rain, vs::Weather::Sand => tb::Weather::Sand, vs::Weather::Snow => tb::Weather::Snow }
}
fn terrain(t: vs::Terrain) -> tb::Terrain {
    match t { vs::Terrain::None => tb::Terrain::None, vs::Terrain::Electric => tb::Terrain::Electric, vs::Terrain::Grassy => tb::Terrain::Grassy, vs::Terrain::Misty => tb::Terrain::Misty, vs::Terrain::Psychic => tb::Terrain::Psychic }
}

/// `base`: each side's four as Tyranitar built them from the paste, in the order they were brought (`mon`).
pub fn position(b: &vs::Battle, base: &[Vec<tb::Mon>; 2], seed: u64) -> tb::Battle {
    let (d, t) = (dex(), td::dex());
    let mut g = tb::Battle::new(&base[0], &base[1], tb::Dice::Keyed(seed));
    g.weather = weather(b.field.weather); g.wt = b.field.weather_turns;
    g.terrain = terrain(b.field.terrain); g.tt = b.field.terrain_turns;
    g.tr = b.field.trick_room; g.turn = b.turn.min(250) as u8;
    for s in 0..2 {
        let (v, o) = (&b.sides[s], &mut g.sides[s]);
        o.act = v.active; o.tailwind = v.cond.tailwind; o.reflect = v.cond.reflect; o.lscreen = v.cond.light_screen; o.veil = v.cond.aurora_veil;
        o.mega_used = v.mega_used; o.tspikes = v.cond.toxic_spikes; o.spikes = v.cond.spikes; o.rocks = v.cond.stealth_rock; o.web = v.cond.sticky_web;
        o.fainted = v.mons[..v.n as usize].iter().filter(|m| !m.alive()).count() as u8;
        for i in 0..v.n as usize {
            let (m, x) = (&v.mons[i], &mut o.mons[i]);
            // forme: a Mega keeps its slot in `mega`; Palafin and Aegislash trade stats with the spare set
            if let Some(sp) = t.species(&d.sp(m.species).id) {
                if sp != x.sp { if !t.species[sp as usize].mega { std::mem::swap(&mut x.stats, &mut x.mega_stats); } x.sp = sp; }
            }
            x.stats = m.stats; x.stats[0] = m.maxhp; x.hp = if m.alive() { m.hp } else { 0 };
            x.item_ix = if m.item == vgc::dex::NO_ITEM { u16::MAX } else { t.item(&d.item(m.item).id).unwrap_or(u16::MAX) };
            x.item = if x.item_ix == u16::MAX { td::It::None } else { t.items[x.item_ix as usize].kind };
            x.base_ab = td::Ab::from_id(&d.abilities[m.base_ability as usize].id);
            x.status = match m.status { Status::None => 0, Status::Brn => tb::BRN, Status::Par => tb::PAR, Status::Slp => tb::SLP, Status::Frz => tb::FRZ, Status::Psn => tb::PSN, Status::Tox => tb::TOX };
            x.ctr = m.status_turns;
            if m.vol.disguise_busted || d.sp(m.species).id.contains("busted") { x.busted = true; }
            x.fresh();
            if !m.active { continue; }
            let (u, y) = (&m.vol, &mut x.v);
            let slot = |id| m.move_slot(id).map_or(tb::NONE, |k| k as u8);
            let foe_or_ally = |loc: i8| { let p = Pos::new(s, (v.active[1] == i as u8) as usize); p.from_loc(loc).map_or((1 - s as u8) * 2, |q| q.side * 2 + q.slot) };
            for k in 0..7 { y.boosts[k] = m.boosts[k]; }
            let ty = |q: vgc::dex::Type| if (q as u8) < 18 { q as u8 } else { td::NOTYPE };
            y.types = [ty(m.types[0]), ty(m.types[1])];
            y.ab = if u.ability_suppressed { td::Ab::None } else { td::Ab::from_id(&d.abilities[m.ability as usize].id) };
            y.acts = m.move_actions; y.fresh = m.active_turns == 0;
            // Protect used the turn before (once a turn has ended the referee keeps only the count), or this turn if somebody is to be replaced
            if u.stall_counter > 1 { y.stall = u.stall_counter; y.stall_turn = if b.request == RequestKind::Move { g.turn.saturating_sub(1) } else { g.turn }; }
            if u.ally_switch > 0 { y.aswitch = (u.ally_switch_counter.min(243) as u8, g.turn.saturating_sub(1)); }
            if u.protect != ProtectKind::None { y.protect = td::Fx::Protect; }
            if let Some(l) = u.choice_lock { y.lock = slot(l); }
            if u.encore_turns > 0 { y.encore = (u.encore_turns, u.encore_move); }
            if u.disable_turns > 0 { y.disable = (u.disable_turns, slot(u.disable_move)); }
            // Tyranitar doesn't count PP: a move that has run out is barred the way Disable would
            if y.disable.0 == 0 { if let Some(k) = (0..m.nmoves as usize).find(|&k| m.pp[k] == 0) { y.disable = (9, k as u8); } }
            y.taunt = u.taunt_turns; y.sub = u.substitute; y.conf = u.confusion; y.yawn = u.yawn; y.perish = u.perish;
            y.seed = u.leech_seed.map_or(tb::NONE, |(a, k)| a * 2 + k);
            if u.partial_trap > 0 { if let Some(p) = at(b, u.ptrap_source) { y.trap = (u.partial_trap, p); } }
            y.trapped = u.trapped || u.ingrain;
            if let Some((mv, loc)) = u.charging { let k = slot(mv); if k != tb::NONE { y.charging = (k, foe_or_ally(loc)); y.hidden = matches!(t.moves[x.moves[k as usize] as usize].fx, td::Fx::PhantomForce | td::Fx::Dig | td::Fx::Fly); } }
            if let Some((mv, n, _)) = u.locked_move { let k = slot(mv); if k != tb::NONE { y.rampage = (k, n); } }
            y.recharge = u.recharge; y.dbond = u.destiny_bond; y.imprison = u.imprison; y.throat = u.throat_chop; y.healblock = u.heal_block;
            y.hits_taken = m.times_attacked; y.last = m.last_move.map_or(tb::NONE, slot); y.failed = m.move_last_turn_failed;
            y.flash = u.flash_fire; y.unburden = m.item_lost && m.item == vgc::dex::NO_ITEM; y.glaive = u.glaive_rush > 0; y.charge = u.charge;
            y.slow = u.slow_start; y.protean = u.protean_used; y.curse = u.curse; y.salt = u.salt_cure;
            y.fallen = u.fallen; y.commanding = u.commanding; y.commanded = u.commanded.is_some();
        }
    }
    // a switch in the middle of a turn: who still moves after it, and what this turn did to them
    if b.request == RequestKind::Switch && b.mid_turn && b.queue[..b.qlen as usize].iter().any(|a| a.kind == vs::ActionKind::Residual) {
        let mut acts = [tb::Act::Pass; 4];
        for a in b.queue[..b.qlen as usize].iter().filter(|a| a.kind == vs::ActionKind::Move) {
            let p = Pos { side: a.side, slot: a.slot }; let k = (a.side * 2 + a.slot) as usize; if b.sides[a.side as usize].active[a.slot as usize] != a.mon { continue; }
            acts[k] = tb::Act::Move { slot: a.arg, target: p.from_loc(a.target_loc).map_or((1 - a.side) * 2, |q| q.side * 2 + q.slot), mega: false };
        }
        for s in 0..2 { g.sides[s].wide = b.sides[s].cond.wide_guard; g.sides[s].quick = b.sides[s].cond.quick_guard; for k in 0..2 { let i = b.sides[s].active[k]; if i == tb::NONE { continue; } let (u, y) = (&b.sides[s].mons[i as usize].vol, &mut g.sides[s].mons[i as usize].v);
            y.flinch = u.flinch; y.help = u.helping_hand; y.endure = u.endure; y.roost = u.roost; if u.follow_me { y.follow = td::Fx::FollowMe; } else if u.rage_powder { y.follow = td::Fx::RagePowder; } } }
        g.still_to_come(acts);
    }
    g
}

/// Tyranitar's action for `p` as one of the referee's options; `None` when it isn't one of them.
pub fn action(side: usize, slot: usize, a: tb::Act, opts: &[SlotChoice]) -> Option<SlotChoice> {
    if opts.len() == 1 { return Some(opts[0]); }
    let p = Pos::new(side, slot);
    let same = |x: &&SlotChoice, sl: u8, mg: bool| matches!(**x, SlotChoice::Move { slot, mega, .. } if slot == sl && mega == mg);
    match a {
        tb::Act::Pass => opts.iter().find(|o| **o == SlotChoice::Pass).copied(),
        tb::Act::Switch(i) => opts.iter().find(|o| **o == SlotChoice::Switch(i)).copied(),
        tb::Act::Move { slot: ms, target, mega } => {
            let loc = p.loc_of(Pos { side: target >> 1, slot: target & 1 });
            let o: Vec<&SlotChoice> = opts.iter().filter(|x| same(x, ms, mega)).collect();
            let to = |x: &SlotChoice| if let SlotChoice::Move { target, .. } = x { *target } else { 0 };
            o.iter().find(|x| to(x) == loc)
                // a move that asks for no target has the one option
                .or_else(|| o.iter().find(|x| to(x) == 0 && o.len() == 1))
                // Expanding Force in Psychic Terrain hits both foes; Tyranitar names the first slot even when it's empty
                .or_else(|| o.iter().find(|x| loc > 0 && to(x) > 0))
                .map(|x| **x)
        }
    }
}
/// Zoroark's Illusion can leave the harness's record with nobody of theirs standing though a turn is asked for: Zoroark fell while it
/// looked like a partner, or the partner fell and Zoroark still looks like it. Then nothing could be aimed at. Zoroark is the one
/// standing if it lives, else whoever is known to be left; its slot is the one without the fallen.
pub fn someone_stands(v: &mut serde_json::Value) {
    if v["request"] != "move" { return; } let Some(o) = v["side"].as_u64().map(|x| 1 - x.min(1) as usize) else { return };
    let Some(l) = v["sides"][o]["pokemon"].as_array_mut() else { return }; let up = |x: &serde_json::Value| x["fainted"] != true && x["hpPercent"].as_f64().map_or(true, |h| h > 0.0);
    if l.iter().any(|x| !x["active"].is_null() && up(x)) { return; }
    let is = |x: &serde_json::Value, n: &str| x["baseSpecies"].as_str().or(x["species"].as_str()).map_or(false, |s| s.starts_with(n));
    let left = |f: &dyn Fn(&serde_json::Value) -> bool| l.iter().position(|x| up(x) && f(x));
    let Some(i) = left(&|x| is(x, "zoroark") || is(x, "zorua")).or_else(|| left(&|x| x["revealed"] == true)) else { return };
    let down: Vec<u64> = l.iter().filter_map(|x| x["active"].as_u64()).collect(); let at = (0..2u64).find(|k| !down.contains(k)).unwrap_or(0);
    for x in l.iter_mut() { if x["active"] == at { x["active"] = serde_json::Value::Null; } } l[i]["active"] = at.into(); l[i]["revealed"] = true.into(); l[i]["brought"] = 1.into();
}
/// A Pokémon as Tyranitar builds it from a set, before anything happened to it. A move Tyranitar doesn't know does nothing.
pub fn mon(m: &vs::Mon) -> tb::Mon {
    let (d, t) = (dex(), td::dex()); let id = &d.sp(m.base_species).id; let idle = t.mv("splash").or_else(|| t.mv("celebrate")).unwrap_or(0);
    let species = t.species(id).or_else(|| t.species(&d.sp(m.base_species).base_species)).unwrap_or(0);
    tb::Mon::new(&tyranitar::team::Set { species, item: if m.item == vgc::dex::NO_ITEM { None } else { t.item(&d.item(m.item).id) }, ability: d.abilities[m.base_ability as usize].id.clone(),
        moves: m.moves[..m.nmoves as usize].iter().map(|&x| t.mv(&d.mv(x).id).unwrap_or(idle)).collect(), spread: tyranitar::team::Spread { sp: m.sp, nature: t.nature(&d.natures[m.nature as usize].name).unwrap_or(0) }, has_sp: true })
}
/// What the referee's log would show of an action: `move:ID` or `switch:SPECIES`
pub fn shown(g: &tb::Battle, p: usize, a: &tb::Act) -> String {
    let t = td::dex(); match *a { tb::Act::Move { slot, .. } if slot < 4 => format!("move:{}", t.moves[g.m(p).moves[slot as usize] as usize].id), tb::Act::Switch(i) => format!("switch:{}", t.species[g.sides[p >> 1].mons[i as usize].sp as usize].id), _ => String::new() }
}
/// Both sides of a position as they were before the battle, and the position
pub fn read(p: &vgc::position::Position, seed: u64) -> (tb::Battle, tyranitar::pilot::Chart) {
    let base = [0, 1].map(|s| p.battle.sides[s].mons[..p.battle.sides[s].n as usize].iter().map(mon).collect::<Vec<_>>());
    (position(&p.battle, &base, seed), tyranitar::pilot::chart(&base[0], &base[1]))
}
/// Whether an action fits what one slot was seen doing; `strict`: its target too
pub fn fits(g: &tb::Battle, p: usize, a: &tb::Act, seen: &serde_json::Value, strict: bool) -> bool {
    let t = td::dex(); if seen.is_null() { return true; }
    if let Some(to) = seen["switchTo"].as_str() { let to = to.to_lowercase().replace(|c: char| !c.is_ascii_alphanumeric(), ""); return matches!(a, tb::Act::Switch(i) if { let id = &t.species[g.sides[p >> 1].mons[*i as usize].sp as usize].id; *id == to || to.starts_with(id.as_str()) || id.starts_with(&to) }); }
    match *a { tb::Act::Move { slot, target, .. } if slot < 4 => { let m = &t.moves[g.m(p).moves[slot as usize] as usize]; Some(m.id.as_str()) == seen["move"].as_str() && (!strict || m.target != td::Target::Normal || seen["target"].as_array().map_or(true, |x| match (x[0].as_u64(), x[1].as_u64()) { (Some(s), Some(k)) => s * 2 + k == target as u64, _ => true })) } _ => false }
}
/// The referee's choice as Tyranitar's actions
pub fn back(b: &vs::Battle, g: &tb::Battle, side: usize, c: &vgc::sim::choice::Choice) -> Option<[tb::Act; 2]> {
    let mut out = [tb::Act::Pass; 2];
    for k in 0..2 { let opts = b.slot_options(side, k, false); let p = side * 2 + k; if !g.up(p) { continue; } if let SlotChoice::Switch(i) = c.slots[k] { out[k] = tb::Act::Switch(i); continue; }
        let mut found = None; 'f: for mega in [false, true] { for slot in 0..5u8 { for target in [(1 - side) * 2, (1 - side) * 2 + 1, side * 2 + (1 - k), p] { let a = tb::Act::Move { slot, target: target as u8, mega }; let want = c.slots[k];
            if opts.len() == 1 || matches!(want, SlotChoice::Move { slot: s, mega: m, .. } if s == slot && m == mega) { if action(side, k, a, &opts) == Some(want) && (target < 4) && (slot >= 4 || g.usable(p) >> slot & 1 == 1 || opts.len() == 1) { found = Some(a); if g.up(target) { break 'f; } } } } } }
        out[k] = found?; }
    Some(out)
}

#[cfg(test)]
mod tests {
    /// Zoroark fell while it looked like Farigiraf: the record has nobody left standing
    #[test]
    fn a_fallen_illusion_leaves_the_real_one_standing() {
        let mon = |n: &str, at: Option<u8>, hp: u32, seen: bool| serde_json::json!({"species": n, "baseSpecies": n, "ability": "", "item": "", "moves": ["protect", "psychic"], "nature": "modest", "hpPercent": hp, "fainted": hp == 0, "active": at, "revealed": seen, "brought": seen as u8});
        let side = |l: Vec<serde_json::Value>| serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": l}); let ours = || side(vec![mon("kingambit", Some(0), 100, true), mon("garchomp", Some(1), 100, true)]);
        let mut v = serde_json::json!({"request": "move", "side": 0, "turn": 9, "field": {}, "sides": [ours(), side(vec![mon("ditto", None, 100, false), mon("zoroark", Some(1), 0, true), mon("farigiraf", None, 44, true), mon("sneasler", None, 0, true)])]});
        super::someone_stands(&mut v); let at = |v: &serde_json::Value| v["sides"][1]["pokemon"].as_array().unwrap().iter().map(|x| x["active"].as_u64()).collect::<Vec<_>>(); assert_eq!(at(&v), [None, Some(1), Some(0), None]);
        let (g, _) = super::read(&vgc::position::from_json(&v).unwrap(), 1); assert!(g.up(2) || g.up(3)); let mut l = vec![]; tyranitar::pilot::joints(&g, 0, 14, &mut l); assert!(l.iter().any(|(j, _)| matches!(j[0], super::tb::Act::Move { slot: 1, .. })));
        // the real Farigiraf fell, and Zoroark, never seen as itself, still looks like it
        let mut u = serde_json::json!({"request": "move", "side": 0, "turn": 9, "field": {}, "sides": [ours(), side(vec![mon("ditto", None, 0, true), mon("zoroark", None, 100, false), mon("farigiraf", Some(1), 0, true), mon("sneasler", None, 100, false)])]});
        super::someone_stands(&mut u); assert_eq!(at(&u), [None, Some(0), Some(1), None]); let (g, _) = super::read(&vgc::position::from_json(&u).unwrap(), 1); assert!(g.up(2));
        // somebody stands: nothing changes
        let mut w = v.clone(); w["sides"][1]["pokemon"][1] = mon("zoroark", None, 0, true); w["sides"][1]["pokemon"][3] = mon("sneasler", Some(1), 0, true); let before = w.clone(); super::someone_stands(&mut w); assert_eq!(w, before);
    }
    /// Between turns the state holds only a count of Protects in a row; without it the search takes the next one for certain
    #[test]
    fn a_protect_is_remembered() {
        let mon = |n: &str, at: Option<u8>, v: &[&str]| serde_json::json!({"species": n, "baseSpecies": n, "ability": "", "item": "", "moves": ["protect", "rockslide"], "nature": "jolly", "hpPercent": 100, "active": at, "revealed": true, "brought": 1, "volatiles": v});
        let side = |v: &[&str]| serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": [mon("garchomp", Some(0), v), mon("tyranitar", Some(1), &[]), mon("excadrill", None, &[]), mon("kingambit", None, &[])]});
        let state = |r: &str| serde_json::json!({"request": r, "side": 0, "turn": 5, "field": {}, "sides": [side(&["protect_count:1", "lastmove:protect"]), side(&["protect_count:2"])]});
        for (request, turn) in [("move", 4), ("switch", 5)] {
            let (g, _) = super::read(&vgc::position::from_json(&state(request)).unwrap(), 1);
            assert_eq!([0, 1, 2, 3].map(|p| (g.m(p).v.stall, g.m(p).v.stall_turn)), [(3, turn), (1, 0), (9, turn), (1, 0)]);
        }
    }
}
