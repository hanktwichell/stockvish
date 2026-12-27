//! Logged human games to training records: `node engine/tools/logs/ingest_random.js GAMES /dev/stdout | human OUT.rec`.
//! The sides' ratings, in tens, stand where a self-play record says who is standing at the end (`alive`: 100 is 1000, 255 not known).
//! Positions where no act is known teach the win chance alone and go to OUT.rec.v. What each Pokémon did is the policy's target where it can be told; who won is the value's.
use ditto::rec;
use std::io::{BufRead, Write};
use vgc::logmatch::match_act;
use vgc::state::*;
fn main() {
    let out = std::env::args().nth(1).unwrap();
    let mut w = [out.clone(), format!("{out}.v")].map(|f| std::io::BufWriter::with_capacity(1 << 20, std::fs::File::create(f).unwrap()));
    let (mut n, mut bad, mut seen, mut miss) = (0u64, 0u64, 0u64, 0u64);
    for line in std::io::stdin().lock().lines() {
        let line = line.unwrap();
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) else { bad += 1; continue };
        let Ok(p) = vgc::position::from_json(&v["state"]) else { bad += 1; continue };
        let b = p.battle;
        let Some(win) = v["winner"].as_i64() else { bad += 1; continue };
        let mut single = [[None; 2]; 2];
        for s in 0..2 { for k in 0..2 {
            let a = &v["acts"][s][k];
            if a.is_null() || !b.is_active_alive(Pos::new(s, k)) { continue; }
            let o = b.slot_options(s, k, false); seen += 1;
            match match_act(&b, s, k, &o, a) { Ok(i) => single[s][k] = Some(o[i]), Err(_) => miss += 1 }
        } }
        let g = v["g"].as_str().unwrap_or("").bytes().fold(2166136261u32, |h, c| (h ^ c as u32).wrapping_mul(16777619));
        let y = 1.0 - win as f32;
        let mut alive = [255u8; 2 * ditto::enc::N];
        for s in 0..2 { if let Some(r) = v["rating"][s].as_f64() { alive[s * ditto::enc::N..(s + 1) * ditto::enc::N].fill((r / 10.0).round().clamp(90.0, 250.0) as u8) } }
        let t = rec::Target { mix: [None, None], single, value: y, raw: y, step: 0, outcome: y, group: g, turn: v["turn"].as_u64().unwrap_or(0).min(255) as u8, weight: 1.0, alive };
        let bare = single.iter().flatten().all(|c| c.is_none());
        if rec::write(&b, &t, &mut w[bare as usize]).unwrap() { n += 1 } else { bad += 1 }
    }
    for f in &mut w { f.flush().unwrap() }
    println!("{n} records, {bad} left out; {miss} of {seen} acts not matched");
}
