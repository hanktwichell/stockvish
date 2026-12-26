//! What people chose, as training records for a network of Metagross's shape:
//!
//!   humanrec IN.jsonl OUT.rec [MIN_RATING]
//!
//! IN: `engine/tools/logs/ingest.js` records of public open-sheet replays (a position a turn, and what each Pokémon did).
//! OUT: one record a position (`metagross/src/rec.rs`) from one side's view, drawn by the battle's id and turn: the
//! choice targets are what the players did (one option of each slot, where it could be told), the value target is who won.
//! MIN_RATING: only the choices of players rated at least that (unrated players count as 0); the value is kept either way.
//! No names and no logs reach OUT: features and numbers only.
use metagross::{feat::Feat, rec};
use std::io::{BufRead, Write};
use vgc::logmatch::match_act;
use vgc::position::from_json;
use vgc::state::*;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 3 { eprintln!("humanrec IN.jsonl OUT.rec [MIN_RATING]"); std::process::exit(2); }
    let min: f64 = a.get(3).map_or(0.0, |x| x.parse().unwrap());
    let mut out = std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(&a[2]).unwrap());
    let (mut n, mut bad, mut slots, mut hit) = (0u64, 0u64, 0u64, 0u64);
    let mut buf = vec![];
    for line in std::io::BufReader::new(std::fs::File::open(&a[1]).unwrap()).lines() {
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&line.unwrap()) else { bad += 1; continue };
        let Ok(pos) = from_json(&v["state"]) else { bad += 1; continue };
        let b = pos.battle;
        let Some(w) = v["winner"].as_u64() else { bad += 1; continue };
        if b.ended || b.request != RequestKind::Move { bad += 1; continue; }
        let g = v["g"].as_str().unwrap_or("");
        let h = g.bytes().fold(0xcbf29ce484222325u64, |h, c| (h ^ c as u64).wrapping_mul(0x100000001b3)) ^ (v["turn"].as_u64().unwrap_or(0).wrapping_mul(0x9e3779b97f4a7c15));
        let persp = (h >> 17 & 1) as usize;
        let f = Feat::new(&b, persp, true);
        let mut t: [Vec<f32>; 4] = [0, 1, 2, 3].map(|s| vec![0f32; f.opt[s].len()]);
        let mut pol = [false; 2];
        for side in 0..2 {
            if v["rating"][side].as_f64().unwrap_or(0.0) < min { continue; }
            let sl = f.slots(side);
            for k in 0..2 {
                let act = &v["acts"][side][k];
                if act.is_null() { continue; }
                slots += 1;
                let opts = b.slot_options(side, k, false);
                let Ok(i) = match_act(&b, side, k, &opts, act) else { continue };
                let Some(q) = f.opt[sl[k]].iter().position(|e| e.c == opts[i]) else { continue };
                if q >= rec::MAXO { continue; }
                t[sl[k]][q] = 1.0; hit += 1;
                pol[if side == persp { 0 } else { 1 }] = true;
            }
        }
        let z = if w as usize == persp { 1.0 } else { 0.0 };
        buf.clear();
        rec::write(&f, &rec::Target { op: [&t[0], &t[1], &t[2], &t[3]], pol, z, v: z, aux: [0.5, 0.5, 0.0], turn: b.turn.min(255) as u8 }, &mut buf);
        out.write_all(&buf).unwrap();
        n += 1;
    }
    out.flush().unwrap();
    println!("{n} positions written, {bad} skipped; {hit} of {slots} choices matched to an option");
}
