//! `decisions GAMES.jsonl TURNS.jsonl OUT [threads=3]`: what the human opponents of our ladder games chose, as inputs for `tools/foresee.py`.
//! GAMES is from `tools/ladder_decisions.js`, TURNS what the first engine's `tools/logs/ingest.js` makes of it. An action seen only
//! in part (a Pokémon that fainted before it moved) keeps every joint action that fits. With $VGC_HUMAN set to one of the first
//! engine's models of human play, says how well that model predicts the same actions.
mod convert;
use serde_json::Value;
use std::collections::HashMap;
use tyranitar::battle::{Act, Battle};
use tyranitar::{dex as td, foresee::*, pilot::Joint, player::Mind};
use vgc::sim::choice::Choice;

/// Whether an action fits what one slot was seen doing; `strict`: its target too
fn fits(g: &Battle, p: usize, a: &Act, seen: &Value, strict: bool) -> bool {
    let t = td::dex(); if seen.is_null() { return true; }
    if let Some(to) = seen["switchTo"].as_str() { let to = to.to_lowercase().replace(|c: char| !c.is_ascii_alphanumeric(), ""); return matches!(a, Act::Switch(i) if { let id = &t.species[g.sides[p >> 1].mons[*i as usize].sp as usize].id; *id == to || to.starts_with(id.as_str()) || id.starts_with(&to) }); }
    match *a { Act::Move { slot, target, .. } if slot < 4 => { let m = &t.moves[g.m(p).moves[slot as usize] as usize]; Some(m.id.as_str()) == seen["move"].as_str() && (!strict || m.target != td::Target::Normal || seen["target"].as_array().map_or(true, |x| x[0].as_u64().unwrap() * 2 + x[1].as_u64().unwrap() == target as u64)) } _ => false }
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let threads: usize = a.iter().find_map(|x| x.strip_prefix("threads=")).map_or(3, |x| x.parse().unwrap()); let get = |f: &str| std::fs::read_to_string(f).unwrap();
    let ours: HashMap<String, usize> = get(&a[1]).lines().map(|l| { let v: Value = serde_json::from_str(l).unwrap(); (v["id"].as_str().unwrap().to_string(), v["reviewed"].as_u64().unwrap() as usize) }).collect();
    let text = get(&a[2]); let lines: Vec<&str> = text.lines().collect(); let mind = Mind::standard(); let human = if std::env::var("VGC_HUMAN").is_ok() { vgc::search::human::model() } else { None };
    let out: Vec<(Vec<u8>, [usize; 5], f64, f64)> = std::thread::scope(|s| lines.chunks(lines.len().div_ceil(threads)).map(|l| { let (mind, ours) = (&mind, &ours); s.spawn(move || { let mut out = vec![]; let mut n = [0usize; 5]; let (mut hum, mut any) = (0.0f64, 0.0f64);
        for l in l { let v: Value = serde_json::from_str(l).unwrap(); let id = v["g"].as_str().unwrap(); let o = 1 - ours[id]; let seen = &v["acts"][o]; if seen[0].is_null() && seen[1].is_null() { n[1] += 1; continue; }
            let Ok(p) = vgc::position::from_json(&v["state"]) else { n[2] += 1; continue }; let (g, c) = convert::read(&p, 1); if g.over() { n[2] += 1; continue; } let w = view(&mind.judge, &c, &g, o); if w.js[o].len() < 2 || w.js[o].len() > 200 { n[1] += 1; continue; }
            let hit = |j: &Joint, strict: bool| (0..2).all(|k| fits(&g, o * 2 + k, &j[k], &seen[k], strict)); let mut k: Vec<u32> = (0..w.js[o].len()).filter(|&i| hit(&w.js[o][i].0, true)).map(|i| i as u32).collect(); if k.is_empty() { k = (0..w.js[o].len()).filter(|&i| hit(&w.js[o][i].0, false)).map(|i| i as u32).collect(); }
            if k.is_empty() { n[3] += 1; if n[3] < 4 { eprintln!("not listed: {id} turn {} {seen} {:?}", v["turn"], [0, 1].map(|i| g.up(o * 2 + i).then(|| g.m(o * 2 + i).moves.map(|m| td::dex().moves[m as usize].id.as_str())))); } continue; }
            if let Some(h) = human { let b = &p.battle; let slots = [0, 1].map(|k| b.slot_options(o, k, false)); let cs: Vec<(usize, Choice)> = w.js[o].iter().enumerate().filter_map(|(i, j)| Some((i, Choice { slots: [convert::action(o, 0, j.0[0], &slots[0])?, convert::action(o, 1, j.0[1], &slots[1])?] }))).collect(); let q = h.joint_probs(b, o, &cs.iter().map(|x| x.1).collect::<Vec<_>>()); let z: f32 = q.iter().sum(); let x: f32 = cs.iter().zip(&q).filter(|(c, _)| k.contains(&(c.0 as u32))).map(|x| x.1).sum(); hum -= ((x / z).max(1e-6) as f64).ln(); any -= (k.len() as f64 / w.js[o].len() as f64).ln(); }
            let f = features(&g, &w, o); let game = id.bytes().fold(7u32, |h, b| h.wrapping_mul(16777619) ^ b as u32); n[0] += 1;
            out.extend(game.to_le_bytes()); out.extend((f.len() as u32).to_le_bytes()); out.extend((k.len() as u32).to_le_bytes()); for i in k { out.extend(i.to_le_bytes()); } for x in f.iter().flatten() { out.extend(x.to_le_bytes()); } }
        (out, n, hum, any) }) }).collect::<Vec<_>>().into_iter().map(|h| h.join().unwrap()).collect());
    let n: Vec<usize> = (0..5).map(|i| out.iter().map(|x| x.1[i]).sum()).collect(); println!("{} decisions; {} with nothing to see or choose, {} unreadable, {} not among the options", n[0], n[1], n[2], n[3]);
    if human.is_some() { println!("the first engine's human model: log loss {:.3}, against {:.3} for any option alike", out.iter().map(|x| x.2).sum::<f64>() / n[0] as f64, out.iter().map(|x| x.3).sum::<f64>() / n[0] as f64); }
    std::fs::write(&a[3], out.into_iter().flat_map(|x| x.0).collect::<Vec<u8>>()).unwrap();
}
