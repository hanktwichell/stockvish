//! `asked ROWS.jsonl [ms=100] [threads=4] [start=0.65/0.05/0.2/0.05] [worlds=8] [out=FILE]`: what knowing more about the other side is worth. A row is a turn of a
//! recorded game: `asks`, the same position as told to the player in several ways (as it was in the game, then with better guesses or the
//! truth filled in), `names` for them, `truth`, the position with everything known, `me`, our side, and `acts`, what both sides did. The player
//! chooses for each way; each choice is played against the real reply in the true position, 16 rolls of the dice, and judged by the value
//! network and by the first engine's ($VGC_EVAL_WEIGHTS). `given`: choices of other players (`givers`) in the first way's position. Differences are to the first way, in win chance a turn.
#[allow(dead_code)]
mod convert;
use serde_json::Value;
use std::collections::HashMap;
use tyranitar::{battle::*, foresee::*, pilot::Joint, player::{Mind, Player}, search::{Judge, Sends}};
use vgc::sim::choice::{Choice, SlotChoice};
/// The same action in another copy of the position, where our Pokémon and their moves may be listed otherwise
fn moved(j: &Joint, a: &Battle, b: &Battle, me: usize) -> Option<Joint> {
    let mut out = *j; for k in 0..2 { match j[k] { Act::Switch(i) => { let sp = a.sides[me].mons[i as usize].sp; out[k] = Act::Switch(b.sides[me].mons[..b.sides[me].n as usize].iter().position(|m| m.sp == sp)? as u8); }
        Act::Move { slot, target, mega } if slot < 4 => { let m = a.m(me * 2 + k).moves[slot as usize]; out[k] = Act::Move { slot: b.m(me * 2 + k).moves.iter().position(|x| *x == m)? as u8, target, mega }; } _ => {} } } Some(out)
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let num = |k: &str, d: usize| a.iter().find_map(|x| x.strip_prefix(k)?.strip_prefix('=')?.parse().ok()).unwrap_or(d); let (ms, threads, count) = (num("ms", 100), num("threads", 4), num("worlds", 8));
    let text = std::fs::read_to_string(&a[1]).unwrap(); let lines: Vec<&str> = text.lines().collect(); let mut mind = Mind::standard(); let st: Vec<f32> = a.iter().find_map(|x| x.strip_prefix("start=")).unwrap_or("0.65/0.05/0.2/0.05").split('/').map(|x| x.parse().unwrap()).collect(); mind.start = [st[0], st[1], st[2], st[3], 1.0 - st[0] - st[1] - st[2] - st[3]]; let mind = &mind;
    let first: Value = serde_json::from_str(lines[0]).unwrap(); let names: Vec<String> = first["names"].as_array().unwrap().iter().chain(first["givers"].as_array().into_iter().flatten()).map(|x| x.as_str().unwrap().to_string()).collect(); let n = names.len(); let out_file = a.iter().find_map(|x| x.strip_prefix("out=")).map(|f| std::sync::Mutex::new(std::fs::File::create(f).unwrap())); let next = std::sync::atomic::AtomicUsize::new(0); let odd = std::sync::atomic::AtomicUsize::new(0);
    let rows: Vec<(String, u64, Vec<[f64; 2]>)> = std::thread::scope(|s| (0..threads).map(|_| s.spawn(|| { let mut out = vec![]; loop {
        let z = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); let Some(l) = lines.get(z) else { return out }; let v: Value = serde_json::from_str(l).unwrap(); let one = || -> Option<(String, u64, Vec<[f64; 2]>)> {
            let me = v["me"].as_u64()? as usize; let o = 1 - me; let p = vgc::position::from_json(&v["truth"]).ok()?; let (g, c) = convert::read(&p, 1); let seen = &v["acts"][o]; if g.over() || (0..2).any(|k| g.up(o * 2 + k) && seen[k].is_null()) { return None; }
            let w = view(&mind.judge, &c, &g, o); let did = w.js[o].iter().map(|x| x.0).find(|j: &Joint| (0..2).all(|k| convert::fits(&g, o * 2 + k, &j[k], &seen[k], true)))?;
            let b = &p.battle; let slots = |s: usize| [0, 1].map(|k| b.slot_options(s, k, false)); let (mine, their) = (slots(me), slots(o)); let to = |s: usize, l: &[Vec<SlotChoice>; 2], j: &Joint| -> Option<Choice> { Some(Choice { slots: [convert::action(s, 0, j[0], &l[0])?, convert::action(s, 1, j[1], &l[1])?] }) }; let reply = to(o, &their, &did)?;
            let judge = |j: &Joint| -> Option<[f64; 2]> { let ch = to(me, &mine, j)?; let v = (0..16u64).map(|r| { let mut x = g; x.dice = Dice::Keyed(tyranitar::rng::Rng::new(z as u64 * 97 + r).next()); let q = if me == 0 { [j[0], j[1], did[0], did[1]] } else { [did[0], did[1], j[0], j[1]] }; x.play_turn(q, &mut Sends { judge: &mind.judge, c: &c });
                let v = if x.over() { if x.winner == 0 { 1.0 } else if x.winner == 1 { 0.0 } else { 0.5 } } else { mind.judge.value(&x, &c) }; (if me == 0 { v } else { 1.0 - v }) as f64 }).sum::<f64>() / 16.0; Some([v, vgc::search::value_pair(b, me, ch, reply, 16, z as u64) as f64]) };
            let mut known: Vec<(Joint, [f64; 2])> = vec![]; let mut r = vec![];
            for q in v["asks"].as_array()? { let at = q["side"].as_u64()? as usize; if at != me { return None; } let ps = vgc::position::determinizations(q, count, z as u64 + 11).ok()?; let worlds: Vec<_> = ps.iter().map(|p| convert::read(p, z as u64)).collect();
                let mut y = Player::new(mind, me, [vec![], vec![]], std::time::Duration::from_millis(ms as u64), z as u64); let f = y.choose_worlds(&worlds, None); let mut s = [0.0; 2];
                for (j, w) in &f.mix[me] { let j = moved(j, &worlds[0].0, &g, me)?; let x = match known.iter().find(|x| x.0 == j) { Some(x) => x.1, None => { let x = judge(&j)?; known.push((j, x)); x } }; for i in 0..2 { s[i] += *w as f64 * x[i]; } } r.push(s); }
            // other players' choices for the first way, as Showdown would hear them
            if let Some(l) = v["given"].as_array() { let ps = vgc::position::determinizations(&v["asks"][0], 1, 1).ok()?; let (q, w) = (ps[0].battle, convert::read(&ps[0], 1).0); let legal = q.legal_choices(me, false);
                for x in l { let x = x.as_str()?; let ch = legal.iter().find(|c| q.choice_string(me, c) == x)?; let j = moved(&convert::back(&q, &w, me, ch)?, &w, &g, me)?; r.push(match known.iter().find(|x| x.0 == j) { Some(x) => x.1, None => judge(&j)? }); } }
            if let Some(f) = &out_file { use std::io::Write; writeln!(f.lock().unwrap(), "{}", serde_json::json!({"g": v["g"], "turn": v["turn"], "row": z, "r": r})).ok(); }
            Some((v["g"].as_str()?.to_string(), v["turn"].as_u64()?, r)) };
        match one() { Some(x) => out.push(x), None => { odd.fetch_add(1, std::sync::atomic::Ordering::Relaxed); } } } })).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
    println!("{} turns of {} games, {} left out, {ms} ms a choice", rows.len(), rows.iter().map(|x| &x.0).collect::<std::collections::HashSet<_>>().len(), odd.into_inner());
    for (when, lo, hi) in [("all turns", 0, 999), ("turn 1", 1, 1), ("turns 2-3", 2, 3), ("later", 4, 999)] { let rows: Vec<_> = rows.iter().filter(|x| x.1 >= lo && x.1 <= hi).collect(); if rows.is_empty() { continue; } println!("{when}: {}", rows.len());
        for (q, who) in ["Tyranitar's judge", "the first engine's"].iter().enumerate() { for k in 1..n { let l = rows.len() as f64; let d = |x: &(String, u64, Vec<[f64; 2]>)| x.2[k][q] - x.2[0][q]; let m = rows.iter().map(|x| d(x)).sum::<f64>() / l; let mut by: HashMap<&str, f64> = HashMap::new(); for x in &rows { *by.entry(&x.0).or_default() += d(x) - m; } let e = 1.96 * by.values().map(|x| x * x).sum::<f64>().sqrt() / l; println!("  {:18} {:24} {:+.2} ± {:.2} points a turn", who, names[k], 100.0 * m, 100.0 * e); } } }
}
