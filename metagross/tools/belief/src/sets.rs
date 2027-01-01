//! The belief of `metagross/src/belief.rs` for every decision of a dump (`dump.js`), in the form `score.py --sets` reads (per Pokémon the sets without stat points, the points by item and nature, and the harness's whole sets where they get a share):
//!   sets DUMP.jsonl BOOK.json OUT.jsonl [name=value,...] [--top K] [--net NET]
//! BOOK.json: real teams without those of the test (`engine/tools/held_book.js`), or `-` for none. Also prints how long a
//! belief takes to build and a world to draw, and checks that the position reader takes every world.
//! With `--net NET` and `choices=T` among the knobs, the opponent's choices are read too (`belief::Record`), as the engine
//! reads them: after each decision of a game the record takes what the dump's `oppdid` says they did that turn, judged
//! by that network in the first world drawn for the decision.
use metagross::belief::{self, Belief, Book, Params, Record};
use metagross::judge::Judge;
use serde_json::{json, Value};
use std::io::{BufRead, BufReader, BufWriter, Write};
use std::time::Instant;

fn main() -> Result<(), String> {
    let a: Vec<String> = std::env::args().skip(1).collect();
    if a.len() < 3 {
        return Err("usage: sets DUMP.jsonl BOOK.json OUT.jsonl [name=value,...] [--top K]".into());
    }
    let book = if a[1] == "-" { Book::empty() } else { Book::load(&a[1])? };
    let p = a.get(3).filter(|x| x.contains('=')).map_or(Params::default(), |x| Params::parse(x));
    let top = a.iter().position(|x| x == "--top").and_then(|i| a.get(i + 1)).and_then(|x| x.parse().ok()).unwrap_or(usize::MAX);
    let mut out = BufWriter::new(std::fs::File::create(&a[2]).map_err(|e| e.to_string())?);
    let (mut n, mut build, mut draw, mut bad) = (0u32, 0.0, 0.0, 0u32);
    let mut judge = a.iter().position(|x| x == "--net").and_then(|i| a.get(i + 1)).filter(|_| p.choices > 0.0).map(|path| metagross::player::judge(path));
    let (mut rec, mut game, mut read) = (Record::default(), String::new(), 0u32);
    for line in BufReader::new(std::fs::File::open(&a[0]).map_err(|e| e.to_string())?).lines() {
        let d: Value = serde_json::from_str(&line.map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
        let t0 = Instant::now();
        let id = format!("{}|{}", d["game"], d["side"]);
        if id != game {
            game = id;
            rec = Record::default();
        }
        let mut b = Belief::new(&d["state"], &book, &p)?;
        b.read(&rec);
        build += t0.elapsed().as_secs_f64();
        if let (Some(j), Some(did)) = (judge.as_mut(), d.get("oppdid").and_then(|x| x.as_array())) {
            let obs = [did.get(0).and_then(|x| x.as_str()).unwrap_or("-"), did.get(1).and_then(|x| x.as_str()).unwrap_or("-")];
            if let Some((_, w)) = b.worlds(&d["state"], 1, n as u64).into_iter().next() {
                if let Ok(pos) = vgc::position::from_json(&w) {
                    let foe = 1 - pos.side.min(1);
                    let before = rec.seen.len();
                    rec.observe(&b, &pos.battle, foe, &pos.source_index[foe], obs, &mut |t| { let s = j.see(t, true); let [l0, l1] = s.legal; let [p0, p1] = s.prior; if foe == 0 { (l0, p0) } else { (l1, p1) } });
                    read += (rec.seen.len() - before) as u32;
                }
            }
        }
        // the sets without their points, and the points apart by item and nature: a set's chance is its weight times its points'
        let mons: Vec<Value> = b.mons.iter().map(|m| {
            let lean = if m.harness.is_empty() { 0.0 } else if m.guesses.is_empty() { 1.0 } else { p.harness.clamp(0.0, 1.0) };
            let g: Vec<Value> = m.guesses.iter().take(top).map(|g| json!([((1.0 - lean) * g.w * 1e6).round() / 1e6, g.item, g.ability, g.nature, g.moves])).collect();
            let h: Vec<Value> = m.harness.iter().filter(|_| lean > 0.0).map(|h| json!([lean * h.w, h.item, h.ability, h.nature, h.moves, h.sp])).collect();
            let mut points = serde_json::Map::new();
            for g in m.guesses.iter().take(top) {
                points.entry(format!("{}|{}", g.item, g.nature)).or_insert_with(|| json!(m.spreads(&g.item, &g.nature, &p).0.iter().map(|x| json!([x.0, (x.1 * 1e5).round() / 1e5])).collect::<Vec<_>>()));
            }
            json!({"g": g, "h": h, "p": points})
        }).collect();
        writeln!(out, "{}", json!({"mons": mons})).map_err(|e| e.to_string())?;
        if n % 16 == 0 {
            let t0 = Instant::now();
            let w = b.worlds(&d["state"], 8, n as u64);
            draw += t0.elapsed().as_secs_f64() / 8.0;
            bad += w.iter().filter(|x| vgc::position::from_json(&x.1).is_err()).count() as u32;
        }
        n += 1;
    }
    if judge.is_some() {
        eprintln!("{read} choices read");
    }
    eprintln!("{n} decisions; a belief takes {:.2} ms to build, a world {:.3} ms to draw; {bad} worlds the position reader refused", 1e3 * build / n.max(1) as f64, 1e3 * draw / (n / 16).max(1) as f64);
    Ok(())
}
