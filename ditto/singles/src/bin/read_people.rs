//! `read_people GAMES.jsonl NET THREADS MOST`: does reading choices with our own policy (`read=`) find people's sets, as it does our own? Ladder replays, both
//! sides: for the Pokemon out, the odds given to the sets that agree with all it has shown by the game's end, by how far its choices are trusted.
//! Bits lost, the lower the better; less trust 0 with 95% ranges over games. The other Pokemon's sets are guessed from the whole log.
use pikapro::*;
use pikapro_protocol::channel::*;
use singles::{feat::*, guess::*, net::*, world::*, *};
use std::collections::HashMap;
const T: [f32; 7] = [0.0, 0.15, 0.3, 0.5, 0.7, 1.0, 1.4];
type Sum = [f64; 8];
#[derive(Clone, Copy, Default)] struct Did { mv: Option<(MoveIdOf, bool)>, to: Option<u8>, over: bool }
type MoveIdOf = pikapro_data::MoveId;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let net = Net::read(&a[2]).unwrap(); let th: usize = a[3].parse().unwrap(); let most: usize = a[4].parse().unwrap(); let text = std::fs::read_to_string(&a[1]).unwrap(); let lines: Vec<&str> = text.lines().take(most).collect(); pool();
    let next = std::sync::atomic::AtomicUsize::new(0); let out = std::sync::Mutex::new(vec![]); std::panic::set_hook(Box::new(|_| {}));
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); let f = Format::gen9_random_battle(); loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g >= lines.len() { break; } let j: serde_json::Value = serde_json::from_str(lines[g]).unwrap(); let Some(log) = j["log"].as_str() else { continue };
        if let Ok(Some(x)) = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| one(log, &f, &base, g as u64, &net))) { out.lock().unwrap().push(x) }
    } }); });
    let o: Vec<Sum> = out.into_inner().unwrap(); let k: f64 = o.iter().map(|x| x[7]).sum(); println!("{} games, {k} looks", o.len());
    for (i, t) in T.iter().enumerate() { let m = o.iter().map(|x| x[i]).sum::<f64>() / k; let d = o.iter().map(|x| x[i] - x[0]).sum::<f64>() / k; let e = 1.96 * o.iter().map(|x| (x[i] - x[0] - d * x[7]).powi(2)).sum::<f64>().sqrt() / k; println!("trust {t}: {m:.4} bits, {d:+.4} +- {e:.4}") }
}
fn one(log: &str, f: &Format, base: &Battle, seed: u64, net: &Net) -> Option<Sum> {
    let mut p = ChannelParser::new(f, None); p.set_exact_hp(true); let mut k = Known::watching(f); let mut at: Vec<(Known, [Did; 2])> = vec![]; let mut did = [Did::default(); 2]; let mut moved = false; let mut win = None;
    for l in log.lines() {
        let mut ev = vec![]; let kind = p.feed(l, &mut |e| ev.push(e)); if let LineKind::End(w) = kind { win = Some(w) }
        for e in ev {
            if let BattleEvent::Turn { .. } = e { if let Some(x) = at.last_mut() { x.1 = did } did = Default::default(); moved = false; k.event(&e); at.push((k.clone(), did)); continue; }
            // before anyone moves, a switch is a choice; later it is something else's doing
            match &e {
                BattleEvent::Terastallize { actor, .. } => did[actor.pos.side.index()].mv = Some((Default::default(), true)),
                BattleEvent::Move { user, move_id, from, .. } => { let d = &mut did[user.pos.side.index()]; if from.is_none() && !d.over { let t = d.mv.is_some_and(|m| m.1); d.mv = Some((*move_id, t)); d.over = true } moved = true }
                BattleEvent::Cant { actor, .. } | BattleEvent::CantNoPp { actor, .. } => { did[actor.pos.side.index()].over = true; moved = true }
                BattleEvent::Upkeep => for d in &mut did { d.over = true },
                _ => {}
            }
            let sw = if let BattleEvent::Switch { actor, .. } = &e { Some(*actor) } else { None }; k.event(&e);
            if let Some(a) = sw { let d = &mut did[a.pos.side.index()]; if !moved && !d.over { d.to = k.log.row_of_actor(&a); } d.over = true }
        }
    }
    if let Some(x) = at.last_mut() { x.1 = did } let win = win??; if at.len() < 3 { return None } let _ = win;
    let p = pool(); let end = SideId::BOTH.map(|s| Guess::of(&k, s)); let mut r = BattleRng::new(Seed::fast(seed)); let sets = [0, 1].map(|i| end[i].draw(&k, &mut r)); let mut odds: HashMap<(usize, u8, u32), f32> = HashMap::new(); let mut sum = [0f64; 8];
    let class = |x: &(u32, u8)| p.class[x.0 as usize][x.1 as usize];
    for (n, (k, d)) in at.iter().enumerate() { for s in SideId::BOTH {
        let i = s.index(); let Some(w) = k.log.side(s).slots[0].row else { continue }; if k.log.side(s).slots[0].transformed.is_some() { continue }
        let now = Guess::of(k, s); let rows = &now.rows[w as usize]; let last: std::collections::HashSet<u32> = end[i].rows[w as usize].iter().map(class).collect();
        // what was found by the turns before, on what will be seen
        let o: Vec<Option<f32>> = rows.iter().map(|x| odds.get(&(i, w, class(x))).copied()).collect(); let lo = o.iter().flatten().copied().fold(0.0, f32::min); let hit = rows.iter().filter(|x| last.contains(&class(x))).count();
        if hit > 0 && hit < rows.len() { sum[7] += 1.0; for (j, t) in T.iter().enumerate() { let v: Vec<f64> = o.iter().map(|o| ((o.unwrap_or(lo) * t) as f64).exp()).collect(); let of: f64 = v.iter().zip(rows).filter(|x| last.contains(&class(x.1))).map(|x| x.0).sum(); sum[j] -= (of / v.iter().sum::<f64>()).log2() } }
        // this turn's choice
        let d = d[i]; if !(d.to.is_some() || d.over && d.mv.is_some_and(|m| m.0 != Default::default())) || rows.len() < 2 { continue } let met = k.log.side(s).mons.len() as u8; let mut done: Vec<(u32, f32)> = vec![]; let mut sets = sets.clone();
        for x in rows {
            let c = class(x); if done.iter().any(|d| d.0 == c) { continue } sets[i][w as usize] = p.teams[x.0 as usize][x.1 as usize].clone();
            let b = both(k, &sets[0], &sets[1], None, base, seed << 12 ^ n as u64); let l = *b.legal_actions(s); if l.is_waiting() { done.push((c, 0.0)); continue }
            let t = &b.state().side(s).team; let q = net.policy(&net.look(&feat(&b)), &b, s, l.slot(0)); let n = l.slot(0).len() as f32; let mut z = 0.0; let mut can = false;
            for (a, q) in l.slot(0).iter().zip(q) { if match (d.to, *a) { (Some(y), SlotAction::Switch(i)) => { let id = t[i as usize].id; id == y || y >= met && id >= met } (None, SlotAction::Move { .. }) => { let m = d.mv.unwrap(); number(t, *a) == move_no(m.0) + 1000 * m.1 as u16 } _ => false } { z += q; can = true } }
            done.push((c, if can { (0.95 * z + 0.05 / n).ln() } else { (0.02 / n).ln() }));
        }
        for (c, l) in done { *odds.entry((i, w, c)).or_insert(0.0) += l }
    } }
    Some(sum)
}
