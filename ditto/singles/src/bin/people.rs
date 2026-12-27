//! `people GAMES.jsonl OUT HALF THREADS`: ladder replays as training records, the same as self-play's: at each turn the full battle (what
//! the log shows of both sides by the game's end, the rest as the generator deals it), what each player then chose, and the result. HALF
//! 0 or 1: only games of one half (by a hash of the id), 2: all. A choice the log does not show is left out.
use pikapro::*;
use pikapro_protocol::channel::*;
use singles::{feat::*, guess::*, net::*, world::*, *};
use std::io::Write;
#[derive(Clone, Copy, Default)] struct Did { mv: Option<(MoveIdOf, bool)>, to: Option<u8>, over: bool }
type MoveIdOf = pikapro_data::MoveId;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let half: u64 = a[3].parse().unwrap(); let th: usize = a[4].parse().unwrap(); let text = std::fs::read_to_string(&a[1]).unwrap(); let lines: Vec<&str> = text.lines().collect(); pool();
    let next = std::sync::atomic::AtomicUsize::new(0); let out = std::sync::Mutex::new((std::io::BufWriter::new(std::fs::File::create(&a[2]).unwrap()), [0usize; 6]));
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); let f = Format::gen9_random_battle(); loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g >= lines.len() { break; }
        let j: serde_json::Value = serde_json::from_str(lines[g]).unwrap(); let id = j["id"].as_str().unwrap(); let h = id.bytes().fold(7u64, |h, b| mix(h ^ b as u64)); if half < 2 && h & 1 != half { continue; }
        let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| one(j["log"].as_str().unwrap(), &f, &base, h)));
        let mut o = out.lock().unwrap(); match r { Ok(Some((b, n))) => { o.0.write_all(&b).unwrap(); o.1[0] += 1; for i in 0..4 { o.1[i + 1] += n[i] } } _ => o.1[5] += 1 }
    } }); });
    let n = out.into_inner().unwrap().1; println!("{} games, {} left out; {} positions; choices: {} known, {} not shown, {} that the rebuilt battle does not offer", n[0], n[5], n[1], n[2], n[3], n[4]);
}
fn one(log: &str, f: &Format, base: &Battle, seed: u64) -> Option<(Vec<u8>, [usize; 4])> {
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
    if let Some(x) = at.last_mut() { x.1 = did } let win = win??; if at.len() < 3 { return None } let z = (win == SideId::P1) as u8 as f32;
    let g = SideId::BOTH.map(|s| Guess::of(&k, s)); let mut r = BattleRng::new(Seed::fast(seed)); let sets = [0, 1].map(|i| g[i].draw(&k, &mut r)); let mut buf = vec![]; let mut n = [0; 4];
    for (i, (k, d)) in at.iter().enumerate() {
        let b = both(k, &sets[0], &sets[1], None, base, seed ^ i as u64); let mut kind = [[65535u16; 13]; 2]; let mut share = [[0f32; 13]; 2]; n[0] += 1;
        for s in SideId::BOTH {
            let i = s.index(); let l = *b.legal_actions(s); if l.is_waiting() { continue } let t = &b.state().side(s).team; for (j, a) in l.slot(0).iter().take(13).enumerate() { kind[i][j] = number(t, *a) }
            let c = match d[i] { Did { to: Some(w), .. } => t.iter().position(|p| p.id == w).map(|p| 2000 + p as u16), Did { mv: Some((m, tera)), over: true, .. } if m != Default::default() => Some(move_no(m) + 1000 * tera as u16), _ => None };
            match c { None => n[2] += 1, Some(c) => match kind[i].iter().position(|x| *x == c) { Some(j) => { share[i][j] = 1.0; n[1] += 1 } None => n[3] += 1 } }
        }
        let x = feat(&b); buf.extend_from_slice(unsafe { std::slice::from_raw_parts(&x as *const Feat as *const u8, std::mem::size_of::<Feat>()) });
        for x in kind.iter().flatten() { buf.extend(x.to_le_bytes()) } for x in share.iter().flatten() { buf.extend(x.to_le_bytes()) } buf.extend(z.to_le_bytes()); buf.extend(z.to_le_bytes());
    }
    Some((buf, n))
}
