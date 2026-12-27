//! `holds GAMES.jsonl TURNS.jsonl [ms=200] [threads=4] [every=1] [play=24] [hold=12]`: is it worth keeping a Mega Evolution for later? On turns of our
//! ladder games where we could Mega Evolve and the opponent's whole action was seen, the player chooses with and without that option,
//! and its best Mega turn is compared with the same turn without the Mega Evolution. Everything is played against the real reply and finished by two of the first
//! engine's `human` players. Two halves of the playouts tell real differences from luck: one picks, the other counts.
#[allow(dead_code)]
mod convert;
use serde_json::Value;
use std::collections::HashMap;
use vgc::{rng::Xoshiro, search::player::from_spec, sim::{choice::Choice, Ctx}};
use tyranitar::{battle::*, foresee::*, pilot::Joint, player::{Mind, Player}, search::plain};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let num = |k: &str, d: usize| a.iter().find_map(|x| x.strip_prefix(k).and_then(|x| x.strip_prefix('='))).map_or(d, |x| x.parse().unwrap()); let (ms, threads, every, play) = (num("ms", 200), num("threads", 4), num("every", 1), num("play", 24)); let get = |f: &str| std::fs::read_to_string(f).unwrap();
    let ours: HashMap<String, usize> = get(&a[1]).lines().map(|l| { let v: Value = serde_json::from_str(l).unwrap(); (v["id"].as_str().unwrap().to_string(), v["reviewed"].as_u64().unwrap() as usize) }).collect();
    let text = get(&a[2]); let lines: Vec<&str> = text.lines().step_by(every).collect(); let shy: Vec<f32> = a.iter().find_map(|x| x.strip_prefix("shy=")).unwrap_or("0/0.01/0.02/0.04/0.08").split('/').map(|x| x.parse().unwrap()).collect(); let mk = |hold: usize, shy: f32| { let mut m = Mind::standard(); m.start = [0.65, 0.05, 0.2, 0.05, 0.05]; m.hold = hold; m.shy = shy; m }; let mut minds = vec![mk(0, 0.0)]; for x in &shy { minds.push(mk(num("hold", 12), *x)); }
    let next = std::sync::atomic::AtomicUsize::new(0);
    // game, turn, the Pokémon, our two on the field with stones, share put on holding, value with and without the option; best Mega turn and the same held, by halves
    let rows: Vec<(String, u8, String, Vec<f64>, Vec<f64>, [[f64; 2]; 2])> = std::thread::scope(|s| (0..threads).map(|_| { let (lines, minds, ours, next) = (&lines, &minds, &ours, &next); s.spawn(move || { let mut out = vec![]; loop {
        let z = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); let Some(l) = lines.get(z) else { return out }; let v: Value = serde_json::from_str(l).unwrap(); let id = v["g"].as_str().unwrap(); let me = ours[id]; let o = 1 - me; let seen = &v["acts"][o];
        let Ok(p) = vgc::position::from_json(&v["state"]) else { continue }; let (g, c) = convert::read(&p, 1); if g.over() || (0..2).any(|k| g.up(o * 2 + k) && seen[k].is_null()) || !(0..2).any(|k| g.up(me * 2 + k) && g.can_mega(me * 2 + k)) { continue; }
        let w = view(&minds[0].judge, &c, &g, o); let Some(did) = w.js[o].iter().map(|x| x.0).find(|j: &Joint| (0..2).all(|k| convert::fits(&g, o * 2 + k, &j[k], &seen[k], true))) else { continue };
        let b = &p.battle; let slots = |s: usize| [0, 1].map(|k| b.slot_options(s, k, false)); let (mine, their) = (slots(me), slots(o)); let to = |s: usize, l: &[Vec<vgc::sim::choice::SlotChoice>; 2], j: &Joint| -> Option<Choice> { Some(Choice { slots: [convert::action(s, 0, j[0], &l[0])?, convert::action(s, 1, j[1], &l[1])?] }) }; let Some(reply) = to(o, &their, &did) else { continue };
        let end = |j: &Joint| -> Option<[f64; 2]> { let c = to(me, &mine, j)?; let mut t2 = [0.0; 2]; for half in 0..2 { let mut rng = Xoshiro::new(z as u64 * 31 + 5 + half as u64 * 7919); t2[half] = (0..play / 2).map(|q| { let q = q + half * 1000; let mut t = *b; let mut cx = Ctx::new(&mut rng); vgc::search::advance(&mut t, &mut cx, if me == 0 { [c, reply] } else { [reply, c] }); let mut h = [from_spec("human", z as u64 ^ (q as u64) << 20), from_spec("human", !(z as u64) ^ (q as u64) << 20)]; let mut n = 0; while !t.ended && n < 200 { n += 1; let c = [h[0].choose(&t, 0), h[1].choose(&t, 1)]; t.choose(&mut cx, c); } match t.winner { Some(w) if w as usize == me => 1.0, Some(_) => 0.0, None => 0.5 } }).sum::<f64>() / (play / 2) as f64; } Some(t2) };
        let mut known: Vec<(Joint, [f64; 2])> = vec![]; let mut bad = false; let mut score = |j: &Joint| -> [f64; 2] { match known.iter().find(|x| x.0 == *j) { Some(x) => x.1, None => { let v = end(j).unwrap_or_else(|| { bad = true; [0.0; 2] }); known.push((*j, v)); v } } };
        let mix: Vec<Vec<(Joint, f32)>> = (0..minds.len()).map(|k| { let mut y = Player::new(&minds[k], me, [vec![], vec![]], std::time::Duration::from_millis(ms as u64), z as u64); y.choose_worlds(&[(g, c)], None).mix[me].clone() }).collect();
        let megas = |j: &Joint| plain(j).is_some(); let Some(best) = mix[0].iter().filter(|x| megas(&x.0)).max_by(|x, y| x.1.total_cmp(&y.1)).map(|x| x.0) else { continue };
        let held: Vec<f64> = mix.iter().map(|m| m.iter().filter(|x| tyranitar::search::late(&g, me, &x.0)).map(|x| x.1 as f64).sum()).collect();
        let whole: Vec<f64> = mix.iter().map(|m| m.iter().map(|(j, p)| { let s = score(j); *p as f64 * (s[0] + s[1]) / 2.0 }).sum::<f64>()).collect(); let two = [score(&best), score(&plain(&best).unwrap())]; if bad { continue; }
        let name = (0..2).filter(|&k| g.up(me * 2 + k) && g.can_mega(me * 2 + k) && matches!(best[k], Act::Move { mega: true, .. })).map(|k| tyranitar::dex::dex().species[g.m(me * 2 + k).mega as usize].id.clone()).collect::<Vec<_>>().join("+");
        out.push((id.to_string(), g.turn, name, held, whole, two)); } }) }).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
    let show = |what: &str, l: Vec<(&str, f64)>| { let n = l.len() as f64; if n < 2.0 { return; } let m = l.iter().map(|x| x.1).sum::<f64>() / n; let mut by: HashMap<&str, f64> = HashMap::new(); for x in &l { *by.entry(x.0).or_default() += x.1 - m; } let e = 1.96 * by.values().map(|x| x * x).sum::<f64>().sqrt() / n; println!("{what:58} {:5} {:+.4} (95% {:+.4} to {:+.4})", l.len(), m, m - e, m + e); };
    println!("{} turns of {} games", rows.len(), rows.iter().map(|x| &x.0).collect::<std::collections::HashSet<_>>().len());
    for (k, s) in shy.iter().enumerate() { let k = k + 1; show(&format!("the option, to look better by {s}: held on {:.1}%", 100.0 * rows.iter().map(|x| x.3[k]).sum::<f64>() / rows.len() as f64), rows.iter().map(|x| (x.0.as_str(), x.4[k] - x.4[0])).collect()); show("  where it holds at least half the time", rows.iter().filter(|x| x.3[k] >= 0.5).map(|x| (x.0.as_str(), x.4[k] - x.4[0])).collect()); }
    let d = |x: &(String, u8, String, Vec<f64>, Vec<f64>, [[f64; 2]; 2]), h: usize| x.5[1][h] - x.5[0][h];
    show("same turn held instead of Mega", rows.iter().map(|x| (x.0.as_str(), (d(x, 0) + d(x, 1)) / 2.0)).collect());
    show("  if one always knew which is better (upper bound)", rows.iter().map(|x| (x.0.as_str(), ((if d(x, 0) > 0.0 { d(x, 1) } else { 0.0 }) + (if d(x, 1) > 0.0 { d(x, 0) } else { 0.0 })) / 2.0)).collect());
    // how much the difference truly varies from turn to turn: what both halves agree on
    let spread = |l: &[[f64; 2]]| { let n = l.len() as f64; let m = [0, 1].map(|h| l.iter().map(|x| x[h]).sum::<f64>() / n); (l.iter().map(|x| (x[0] - m[0]) * (x[1] - m[1])).sum::<f64>() / (n - 1.0)).max(0.0).sqrt() }; let l: Vec<[f64; 2]> = rows.iter().map(|x| [d(x, 0), d(x, 1)]).collect(); println!("  the true difference varies by {:.4} (standard deviation)", spread(&l));
    for t in 1..5u8 { show(&format!("  on turn {t}"), rows.iter().filter(|x| x.1 == t).map(|x| (x.0.as_str(), (d(x, 0) + d(x, 1)) / 2.0)).collect()); }
    let mut names: HashMap<&str, usize> = HashMap::new(); for x in &rows { *names.entry(&x.2).or_default() += 1; } let mut names: Vec<_> = names.into_iter().collect(); names.sort_by_key(|x| std::cmp::Reverse(x.1));
    for (n, _) in names.iter().take(14) { show(&format!("  {n}"), rows.iter().filter(|x| x.2 == *n).map(|x| (x.0.as_str(), (d(x, 0) + d(x, 1)) / 2.0)).collect()); show(&format!("  {n}: share held"), rows.iter().filter(|x| x.2 == *n).map(|x| (x.0.as_str(), x.3[1])).collect()); }
}
