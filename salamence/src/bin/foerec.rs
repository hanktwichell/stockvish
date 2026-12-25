//! Ladder games to training records of what the opponents chose: `foerec SPLIT OUT POSITIONS...`. SPLIT: a line `game part` for each game
//! to use; the records go to OUT.PART.rec. Only the opponent's choices are targets (a game's id is `game:our side`).
use salamence::rec;
use std::{collections::HashMap, io::{BufRead, BufWriter, Write}};
use vgc::{logmatch::match_act, state::*};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let split: HashMap<String, String> = std::fs::read_to_string(&a[1]).unwrap().lines().filter_map(|l| l.split_once(' ')).map(|(a, b)| (a.into(), b.into())).collect();
    let mut out: HashMap<String, (BufWriter<std::fs::File>, u64, u64)> = HashMap::new(); let mut bad = 0;
    for f in &a[3..] { for line in std::io::BufReader::new(std::fs::File::open(f).unwrap()).lines() {
        let v: serde_json::Value = serde_json::from_str(&line.unwrap()).unwrap();
        let (g, us) = v["g"].as_str().unwrap().split_once(':').unwrap(); let foe = 1 - us.parse::<usize>().unwrap();
        let Some(part) = split.get(g) else { continue };
        let (Ok(p), Some(win)) = (vgc::position::from_json(&v["state"]), v["winner"].as_i64()) else { bad += 1; continue }; let b = p.battle;
        let mut single = [[None; 2]; 2]; let mut n = 0;
        for k in 0..2 { let x = &v["acts"][foe][k]; if x.is_null() || !b.is_active_alive(Pos::new(foe, k)) { continue; } let o = b.slot_options(foe, k, false); if let Ok(i) = match_act(&b, foe, k, &o, x) { single[foe][k] = Some(o[i]); n += 1 } }
        if n == 0 { continue; }
        let y = 1.0 - win as f32;
        let t = rec::Target { mix: [None, None], single, value: y, outcome: y, group: g.parse().unwrap(), turn: v["turn"].as_u64().unwrap_or(0).min(255) as u8, weight: 1.0, alive: [255; 8] };
        let w = out.entry(part.clone()).or_insert_with(|| (BufWriter::new(std::fs::File::create(format!("{}.{part}.rec", a[2])).unwrap()), 0, 0));
        if rec::write(&b, &t, &mut w.0).unwrap() { w.1 += 1; w.2 += n } else { bad += 1 }
    } }
    for (k, (w, n, c)) in &mut out { w.flush().unwrap(); println!("{k}: {n} records, {c} choices") } println!("{bad} left out");
}
