//! `check_world GAMES SEED [zoroark]` (only games with one, or only without): battles rebuilt from one player's knowledge plus the foe's true sets, against the real ones, field by field.
use pikapro::*;
use pikapro::state::SlotCondition;
use singles::{game::*, world::*, *};
use std::collections::HashMap;
/// Each field with its path, one a line, both sides' benches in the same order and without ids.
fn lines(s: &BattleState) -> Vec<String> {
    let mut s = *s;
    for d in &mut s.sides { d.team[1..].sort_by_key(|p| p.set_species); if !d.conditions.slots[0].order.iter().any(|x| *x == SlotCondition::Wish) { d.conditions.slots[0].wish = Default::default() } for (i, p) in d.team.iter_mut().enumerate() { p.id = 0; p.speed = 0; let m = p.stats[pikapro_data::Stat::Hp].max(1) as u32; p.hp = if p.hp == 0 { 0 } else { (p.hp as u32 * 100).div_ceil(m) as u16 }; let c = &mut p.volatile_counters; c.ability_order = 0; c.item_order = 0; let h = p.record.times_attacked; p.record = Default::default(); p.record.times_attacked = h; c.times_attacked = 0; c.attacked_by = 0; c.damaged_by = 0; c.last_move_used = None; p.last_move_target = None; p.last_move_target_loc = 0; c.tera_apparent = false; p.effect_disabled = 0; for m in p.moves.iter_mut() { m.target = None; if i > 0 { m.disabled = false } } if i > 0 { c.ability_state = Default::default(); if let Status::Toxic { counter } = &mut p.status { *counter = 0 } } p.moves.sort_by_key(|m| m.id) } }
    format!("{s:#?}").lines().map(|x| x.to_string()).collect()
}
/// The values of each field, by the fields it stands in.
fn map(l: &[String]) -> HashMap<String, Vec<String>> {
    let mut at: Vec<(usize, String)> = vec![]; let mut m: HashMap<String, Vec<String>> = HashMap::new();
    for x in l { let t = x.trim_start(); let d = x.len() - t.len(); while at.last().is_some_and(|a| a.0 >= d) { at.pop(); } let Some((n, v)) = t.split_once(':') else { continue }; let v = v.trim();
        if v.ends_with(['{', '[', '(']) { at.push((d, n.into())); continue; } m.entry(format!("{}.{n}", at.iter().map(|a| a.1.as_str()).collect::<Vec<_>>().join("."))).or_default().push(v.into()) }
    m
}
fn main() {
    println!("rebuilding with the true sets");
    let a: Vec<String> = std::env::args().collect(); let (n, seed): (u64, u64) = (a[1].parse().unwrap(), a[2].parse().unwrap()); let base = battle(1, 2, 3); let mut bad: HashMap<String, (usize, String)> = HashMap::new(); let (mut points, mut same, mut acts, mut mid) = (0, 0, 0, 0);
    for g in 0..n {
        let z = mix(seed ^ g << 20); let mut x = Game::new(z, z + 1, z + 2); let mut r = BattleRng::new(Seed::fast(z + 3));
        if x.sets.iter().flatten().any(|s| x.b.format().dex.species(s.species).name.starts_with("Zoroark")) != (a.get(3).is_some()) { continue; }
        while !x.b.is_over() {
            for s in SideId::BOTH { if x.asked(s) && r.random(4) == 0 {
                let k = &x.known[s.index()]; let (rest, _) = x.b.rest(); let w = world(k, &x.truth(s), rest[s.foe().index()], &base, z); points += 1; mid += (x.b.request(s) != Request::Move) as usize;
                let set = |b: &Battle| { let mut v: Vec<String> = b.legal_actions(s).slot(0).iter().map(|a| match a { SlotAction::Switch(i) => format!("switch {:?}", b.state().side(s).team[*i as usize].species), SlotAction::Move { index, gimmick, .. } => format!("{:?} {gimmick:?}", b.state().side(s).team[0].moves.get(*index as usize).map(|m| m.id)), a => format!("{a:?}") }).collect(); v.sort(); v };
                if set(&w).iter().filter(|a| !a.contains("(859)")).ne(set(&x.b).iter().filter(|a| !a.contains("(860)"))) { acts += 1; println!("  game {g} turn {} {:?}: only here {:?}, only there {:?}", x.b.turn(), x.b.format().dex.species(x.b.state().side(s).team[0].base_species).name, set(&w).iter().filter(|a| !set(&x.b).contains(a)).collect::<Vec<_>>(), set(&x.b).iter().filter(|a| !set(&w).contains(a)).collect::<Vec<_>>()) }
                let (p, q) = (lines(w.state()), lines(x.b.state()));
                if p == q { same += 1; continue; }
                let mut seen = std::collections::HashSet::new();
                let (p, q) = (map(&p), map(&q));
                for (f, v) in &q { let o = p.get(f); if o != Some(v) && seen.insert(f.clone()) { let e = bad.entry(f.clone()).or_insert((0, format!("game {g} turn {} {s:?}: {} for {}", x.b.turn(), o.map_or("-".into(), |o| o.join(" ").chars().take(150).collect::<String>()), v.join(" ").chars().take(150).collect::<String>()))); e.0 += 1 } }
            } }
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| x.b.legal_actions(s).sample(&mut r))); x.play(c);
        }
    }
    println!("{points} positions ({mid} in the middle of a turn), {same} the same in every field, {acts} with other choices"); let mut v: Vec<_> = bad.into_iter().collect(); v.sort_by_key(|x| std::cmp::Reverse(x.1.0));
    for (f, (n, e)) in v { println!("{n:6} {f}\n       {e}") }
}
