//! `replies GAMES.jsonl TURNS.jsonl [ms=100] [threads=4] [every=1] [other=SPEC] [play=K]`: how our choices would have done against what our ladder opponents really did. On turns of
//! our ladder games where the opponent's whole action was seen, the player chooses for our side with and without its predictions;
//! each choice is played against the real reply with 16 rolls of the dice and what follows is judged by the value network. Sets are as
//! known in hindsight, for both. The difference is in win chance a turn. `other` adds a player of the first engine's (`search:...`), and its
//! simulator and evaluation ($VGC_EVAL_WEIGHTS) judge every choice too, for each judge favours its own. The third judge has no such
//! side: after the turn, two of the first engine's `human` players finish the game, K times.
#[allow(dead_code)]
mod convert;
use serde_json::Value;
use std::collections::HashMap;
use vgc::{rng::Xoshiro, search::player::from_spec, sim::{choice::Choice, Ctx}};
use tyranitar::{battle::*, foresee::*, pilot::Joint, player::{Mind, Player}, search::Judge, search::Sends};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let num = |k: &str, d: usize| a.iter().find_map(|x| x.strip_prefix(k).and_then(|x| x.strip_prefix('='))).map_or(d, |x| x.parse().unwrap()); let (ms, threads, every) = (num("ms", 100), num("threads", 4), num("every", 1)); let get = |f: &str| std::fs::read_to_string(f).unwrap();
    let ours: HashMap<String, usize> = get(&a[1]).lines().map(|l| { let v: Value = serde_json::from_str(l).unwrap(); (v["id"].as_str().unwrap().to_string(), v["reviewed"].as_u64().unwrap() as usize) }).collect();
    let text = get(&a[2]); let lines: Vec<&str> = text.lines().step_by(every).collect(); let mk = |start: [f32; KINDS], none: bool| { let mut m = Mind::standard(); m.start = start; if none { m.readers.clear(); } m };
    let other = a.iter().find_map(|x| x.strip_prefix("other=")); let play = num("play", 0); let names = ["no prediction", "the ladder, some Dragonite (v1.2)", "the ladder and Dragonite (v1.2)", "people", "a bit of each", "mostly the ladder", "the other player"]; let n = 6 + other.is_some() as usize; let minds = [mk([0.0, 0.0, 0.0, 1.0], true), mk([0.8, 0.1, 0.0, 0.1], false), mk([0.4, 0.4, 0.0, 0.2], false), mk([0.0, 0.0, 0.95, 0.05], false), mk([0.3, 0.3, 0.25, 0.15], false), mk([0.65, 0.05, 0.2, 0.1], false)];
    let next = std::sync::atomic::AtomicUsize::new(0);
    let rows: Vec<(String, [[f64; 3]; 7])> = std::thread::scope(|s| (0..threads).map(|_| { let (lines, minds, ours, next) = (&lines, &minds, &ours, &next); s.spawn(move || { let mut out = vec![]; let mut foe = other.map(|x| from_spec(x, 7)); loop {
        let z = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); let Some(l) = lines.get(z) else { return out }; let v: Value = serde_json::from_str(l).unwrap(); let id = v["g"].as_str().unwrap(); let me = ours[id]; let o = 1 - me; let seen = &v["acts"][o];
        let Ok(p) = vgc::position::from_json(&v["state"]) else { continue }; let (g, c) = convert::read(&p, 1); if g.over() || (0..2).any(|k| g.up(o * 2 + k) && seen[k].is_null()) { continue; }
        let w = view(&minds[0].judge, &c, &g, o); let Some(did) = w.js[o].iter().map(|x| x.0).find(|j: &Joint| (0..2).all(|k| convert::fits(&g, o * 2 + k, &j[k], &seen[k], true))) else { continue };
        let val = |j: &Joint| -> f64 { (0..16u64).map(|r| { let mut x = g; x.dice = Dice::Keyed(tyranitar::rng::Rng::new(z as u64 * 97 + r).next()); let q = if me == 0 { [j[0], j[1], did[0], did[1]] } else { [did[0], did[1], j[0], j[1]] }; x.play_turn(q, &mut Sends { judge: &minds[0].judge, c: &c }); let v = if x.over() { if x.winner == 0 { 1.0 } else if x.winner == 1 { 0.0 } else { 0.5 } } else { minds[0].judge.value(&x, &c) }; (if me == 0 { v } else { 1.0 - v }) as f64 }).sum::<f64>() / 16.0 };
        let b = &p.battle; let slots = |s: usize| [0, 1].map(|k| b.slot_options(s, k, false)); let (mine, their) = (slots(me), slots(o)); let to = |s: usize, l: &[Vec<vgc::sim::choice::SlotChoice>; 2], j: &Joint| -> Option<Choice> { Some(Choice { slots: [convert::action(s, 0, j[0], &l[0])?, convert::action(s, 1, j[1], &l[1])?] }) }; let Some(reply) = to(o, &their, &did) else { continue };
        let judge = |j: &Joint| -> Option<[f64; 3]> { let c = to(me, &mine, j)?; let end = if play == 0 { 0.0 } else { let mut rng = Xoshiro::new(z as u64 * 31 + 5); (0..play).map(|q| { let mut t = *b; let mut cx = Ctx::new(&mut rng); vgc::search::advance(&mut t, &mut cx, if me == 0 { [c, reply] } else { [reply, c] }); let mut h = [from_spec("human", z as u64 ^ (q as u64) << 20), from_spec("human", !(z as u64) ^ (q as u64) << 20)]; let mut n = 0; while !t.ended && n < 200 { n += 1; let c = [h[0].choose(&t, 0), h[1].choose(&t, 1)]; t.choose(&mut cx, c); } match t.winner { Some(w) if w as usize == me => 1.0, Some(_) => 0.0, None => 0.5 } }).sum::<f64>() / play as f64 };
            Some([val(j), vgc::search::value_pair(b, me, c, reply, 16, z as u64) as f64, end]) };
        let mut known: Vec<(Joint, [f64; 3])> = vec![]; let mut bad = false; let mut score = |l: &[(Joint, f32)]| -> [f64; 3] { let mut s = [0.0; 3]; for (j, p) in l { let v = match known.iter().find(|x| x.0 == *j) { Some(x) => x.1, None => { let v = judge(j).unwrap_or_else(|| { bad = true; [0.0; 3] }); known.push((*j, v)); v } }; for i in 0..3 { s[i] += *p as f64 * v[i]; } } s };
        let mut r = [[0.0; 3]; 7]; for (k, m) in minds.iter().enumerate() { let mut y = Player::new(m, me, [vec![], vec![]], std::time::Duration::from_millis(ms as u64), z as u64); let f = y.choose_worlds(&[(g, c)], None); r[k] = score(&f.mix[me]); }
        if let Some(f) = &mut foe { let c = f.choose(b, me); match convert::back(b, &g, me, &c) { Some(j) => r[6] = score(&[(j, 1.0)]), None => continue } } if bad { continue; }
        out.push((id.to_string(), r)); } }) }).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
    println!("{} turns of {} games, {ms} ms a choice", rows.len(), rows.iter().map(|x| &x.0).collect::<std::collections::HashSet<_>>().len());
    for (q, judge) in ["judged by Tyranitar's simulator and network", "judged by the first engine's", "judged by playing on to the end"].iter().enumerate() { if q == 2 && play == 0 { break; } println!("{judge}:");
        for k in 0..n { let l = rows.len() as f64; let m = rows.iter().map(|x| x.1[k][q]).sum::<f64>() / l; let d = rows.iter().map(|x| x.1[k][q] - x.1[0][q]).sum::<f64>() / l; let mut by: HashMap<&str, f64> = HashMap::new(); for x in &rows { *by.entry(&x.0).or_default() += x.1[k][q] - x.1[0][q] - d; } let e = by.values().map(|x| x * x).sum::<f64>().sqrt() / l;
            println!("  {:24} {:.4}   {:+.4} (95% {:+.4} to {:+.4})", names[k], m, d, d - 1.96 * e, d + 1.96 * e); }
        // the settings with predictions against each other
        for i in 2..n { for j in 1..i { let l = rows.len() as f64; let g = |x: &(String, [[f64; 3]; 7])| x.1[i][q] - x.1[j][q]; let d = rows.iter().map(g).sum::<f64>() / l; let mut by: HashMap<&str, f64> = HashMap::new(); for x in &rows { *by.entry(&x.0).or_default() += g(x) - d; } let e = 1.96 * by.values().map(|x| x * x).sum::<f64>().sqrt() / l; println!("    {} over {}: {:+.4} (95% {:+.4} to {:+.4})", names[i], names[j], d, d - e, d + e); } } }
}
