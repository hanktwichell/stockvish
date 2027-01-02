//! `real GAMES.jsonl THREADS MOST`: do our rules and rebuilt positions give what Showdown gave? Each turn of ladder replays is played again, both sides choosing what they chose, from worlds
//! with sets that agree with all the game showed by its end (HANDS hands, TIMES lucks each). Where the next turn stands as in none of these replays, something is amiss: our rules, the
//! rebuilt position, or rare luck. Counted by field and by the moves, abilities and items there; names nobody (games by number).
use pikapro::*;
use pikapro_protocol::channel::*;
use pikapro_teams::random_battle::RandomSet;
use singles::{guess::*, replay::chose, world::*, *};
use std::collections::HashMap;
const HANDS: u64 = 8; const TIMES: u64 = 16;
#[derive(Clone)] struct Did2 { d: [Did; 2], odd: bool }
/// A side's facts, as text; the HP apart.
fn facts(b: &Battle) -> Vec<(String, String)> {
    let s = b.state(); let mut o: Vec<(String, String)> = vec![];
    for i in 0..2 { let d = &s.sides[i]; let p = &d.team[0]; let c = &d.conditions; let mut add = |n: &str, v: String| o.push((format!("{i}{n}"), v));
        add("species", format!("{:?}", p.species)); add("ability", format!("{:?}", p.ability)); add("item", format!("{:?}", p.item)); add("types", format!("{:?}", p.types)); add("tera", format!("{}", p.terastallized));
        add("status", format!("{:?}", p.status).split([' ', '{', '(']).next().unwrap().to_string()); add("boosts", format!("{:?}", p.boosts));
        for n in 0..128u32 { if p.volatiles.has(1u128 << n) { add(&format!("vol{n}"), "on".into()) } }
        add("screens", format!("{} {} {}", c.reflect > 0, c.light_screen > 0, c.aurora_veil > 0)); add("hazards", format!("{} {} {} {}", c.stealth_rock, c.spikes, c.toxic_spikes, c.sticky_web)); add("winds", format!("{} {} {}", c.tailwind > 0, c.safeguard > 0, c.mist > 0));
        add("left", format!("{}", d.pokemon_left())); add("future", format!("{}", d.future_moves[0].is_some())); add("wish", format!("{}", c.slots[0].order.len()));
        add("bench", { let mut v: Vec<String> = d.team.iter().skip(1).map(|p| format!("{} {}", p.id, format!("{:?}", p.status).split([' ', '{', '(']).next().unwrap())).collect(); v.sort(); v.join(",") });
    }
    let f = &s.field; o.push((" weather".into(), format!("{:?}", f.weather))); o.push((" terrain".into(), format!("{:?}", f.terrain))); o.push((" rooms".into(), format!("{} {} {} {}", f.trick_room_turns > 0, f.gravity_turns > 0, f.magic_room_turns > 0, f.wonder_room_turns > 0)));
    o
}
fn hp(b: &Battle) -> HashMap<(usize, u8), f32> { let mut m = HashMap::new(); for i in 0..2 { for p in b.state().sides[i].team.iter() { m.insert((i, p.id), p.hp as f32 / p.stats[pikapro_data::Stat::Hp].max(1) as f32); } } m }
#[derive(Default)] struct Sum { turns: usize, tried: usize, bad: Vec<(String, String, usize)>, /// What was at work in every turn tried.
    all: HashMap<String, usize> }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let th: usize = a[2].parse().unwrap(); let most: usize = a[3].parse().unwrap(); let text = std::fs::read_to_string(&a[1]).unwrap(); let lines: Vec<&str> = text.lines().take(most).collect(); pool();
    let next = std::sync::atomic::AtomicUsize::new(0); let out = std::sync::Mutex::new((Sum::default(), 0usize, 0usize)); std::panic::set_hook(Box::new(|_| {}));
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); let f = Format::gen9_random_battle(); loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g >= lines.len() { break; } let j: serde_json::Value = serde_json::from_str(lines[g]).unwrap(); let Some(log) = j["log"].as_str() else { continue };
        let x = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| one(log, &f, &base, g))); let mut o = out.lock().unwrap();
        match x { Ok(s) => { o.1 += 1; o.0.turns += s.turns; o.0.tried += s.tried; o.0.bad.extend(s.bad); for (k, n) in s.all { *o.0.all.entry(k).or_insert(0) += n } } Err(_) => o.2 += 1 }
    } }); });
    let (s, games, broke) = out.into_inner().unwrap(); println!("{games} games, {broke} broke off, {} turns, {} tried, {} facts off", s.turns, s.tried, s.bad.len());
    for (what, w, g) in &s.bad { println!("OFF\t{what}\t{w}\t{g}") }
    for (k, n) in &s.all { println!("ALL\t{k}\t{n}") }
}
fn one(log: &str, f: &Format, base: &Battle, g: usize) -> Sum {
    let mut p = ChannelParser::new(f, None); p.set_exact_hp(true); let mut k = Known::watching(f); let mut at: Vec<(Known, Did2)> = vec![]; let mut did = Did2 { d: Default::default(), odd: false }; let mut moved = false;
    for l in log.lines() {
        let mut ev = vec![]; p.feed(l, &mut |e| ev.push(e));
        for e in ev {
            if let BattleEvent::Turn { .. } = e { if let Some(x) = at.last_mut() { x.1 = did.clone() } did = Did2 { d: Default::default(), odd: false }; moved = false; k.event(&e); at.push((k.clone(), did.clone())); continue; }
            let sd = &mut did;
            match &e {
                BattleEvent::Terastallize { actor, .. } => sd.d[actor.pos.side.index()].mv = Some((Default::default(), true)),
                BattleEvent::Move { user, move_id, from, .. } => { let d = &mut sd.d[user.pos.side.index()]; if from.is_none() && !d.over { let t = d.mv.is_some_and(|m| m.1); d.mv = Some((*move_id, t)); d.over = true } moved = true }
                BattleEvent::Cant { actor, .. } | BattleEvent::CantNoPp { actor, .. } => { sd.d[actor.pos.side.index()].over = true; moved = true }
                // a replacement: another choice in the middle, not played again here
                BattleEvent::Faint { .. } => sd.odd = true,
                BattleEvent::Upkeep => for d in &mut sd.d { d.over = true },
                _ => {}
            }
            let sw = if let BattleEvent::Switch { actor, .. } = &e { Some(*actor) } else { None }; k.event(&e);
            if let Some(a) = sw { let d = &mut did.d[a.pos.side.index()]; if !moved && !d.over { d.to = k.log.row_of_actor(&a) } else { did.odd = true } d_over(&mut did, a.pos.side.index()) }
        }
    }
    let end = SideId::BOTH.map(|s| Guess::of(&k, s)); let mut r = BattleRng::new(Seed::fast(mix(g as u64))); let hands: Vec<[Vec<RandomSet>; 2]> = (0..HANDS).map(|_| [0, 1].map(|i| end[i].draw(&k, &mut r))).collect();
    let mut o = Sum::default(); let dex = &f.dex;
    for n in 0..at.len().saturating_sub(1) {
        o.turns += 1; let (k, d) = (&at[n].0, &at[n].1); let after = &at[n + 1].0; if d.odd || d.d.iter().any(|d| d.to.is_none() && d.mv.is_none_or(|m| m.0 == Default::default())) { continue }
        let mut ends: Vec<Battle> = vec![]; let mut want: Vec<Battle> = vec![]; let (mut none, mut cut) = (0, 0);
        for (h, s) in hands.iter().enumerate() {
            let z = mix((g as u64) << 24 ^ (n as u64) << 8 ^ h as u64); let b = both(k, &s[0], &s[1], None, base, z); want.push(both(after, &s[0], &s[1], None, base, z));
            let (Some(x), Some(y)) = (chose(&b, SideId::P1, &d.d[0], Some), chose(&b, SideId::P2, &d.d[1], Some)) else { none += 1; continue };
            for i in 0..TIMES { let mut b = b.fork(Seed::fast(mix(z ^ i << 40))); if b.submit(SideId::P1, Choice::single(x)).is_err() || b.submit(SideId::P2, Choice::single(y)).is_err() { none += 1; continue } if b.is_over() || SideId::BOTH.iter().any(|s| b.request(*s) != Request::Move) { cut += 1; continue } ends.push(b) }
        }
        // who and what was there
        let mut tags: Vec<String> = vec![]; for i in 0..2 { let did = &d.d[i]; tags.push(match did.to { Some(_) => "move:switch".into(), None => format!("move:{}", dex.move_(did.mv.unwrap().0).name) });
            let p = &want[0].state().sides[i].team[0]; tags.push(format!("mon:{}", dex.species(p.species).name)); tags.push(format!("ability:{}", dex.ability(p.ability).name)); if let Some(x) = p.item { tags.push(format!("item:{}", dex.item(x).name)) } }
        tags.sort(); tags.dedup(); let w = format!("{}|turn {}", tags.join("|"), k.log.turn);
        if none == HANDS { o.bad.push(("not on offer".into(), w, g)); continue } if ends.len() < 16 { if cut > 60 { o.bad.push(("never ends so".into(), w, g)) } continue }
        o.tried += 1; for t in &tags { *o.all.entry(t.clone()).or_insert(0) += 1 }
        let fs: Vec<_> = ends.iter().map(facts).collect(); let ws: Vec<_> = want.iter().map(facts).collect();
        let mut names: Vec<String> = ws.iter().chain(&fs).flatten().map(|x| x.0.clone()).collect(); names.sort(); names.dedup();
        let of = |v: &Vec<(String, String)>, n: &str| v.iter().find(|x| x.0 == n).map(|x| x.1.clone()).unwrap_or_default();
        for n in names { let a: Vec<String> = ws.iter().map(|x| of(x, &n)).collect(); if !fs.iter().any(|x| a.contains(&of(x, &n))) { o.bad.push((format!("{} {} for {}", &n[1..], of(&fs[0], &n), a[0]), format!("{w} side {}", &n[..1]), g)) } }
        let (hs, hw) = (ends.iter().map(hp).collect::<Vec<_>>(), hp(&want[0]));
        for ((i, id), v) in hw { let m: Vec<f32> = hs.iter().filter_map(|x| x.get(&(i, id)).copied()).collect(); if m.is_empty() { continue } let (lo, hi) = (m.iter().copied().fold(9.0, f32::min), m.iter().copied().fold(0.0, f32::max));
            if v > hi + 0.02 || v < lo - 0.02 { o.bad.push((format!("hp {}{}", if id == want[0].state().sides[i].team[0].id { "out " } else { "bench " }, if v > hi { "more" } else { "less" }), format!("{w} side {i} {v:.3} [{lo:.3} {hi:.3}]"), g)) } }
    }
    o
}
fn d_over(d: &mut Did2, i: usize) { d.d[i].over = true }
