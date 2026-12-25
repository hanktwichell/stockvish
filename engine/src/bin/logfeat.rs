//! Features of positions from human games (`tools/logs/ingest.js` records) in `selfgen`'s CSV format, so the
//! evaluation trainers can fit on them: `logfeat IN.jsonl OUT.csv [MIN_RATING]`.
//! With MIN_RATING, only battles where both players' ratings are known and at least that are kept.
//! With --vnet, OUT gets the value network's rows instead (`vgen`'s binary format).
use std::io::{BufRead, Write};
use vgc::position::from_json;
use vgc::search::features::side_pair;

fn main() {
    let mut a: Vec<String> = std::env::args().collect();
    let vnet = a.iter().any(|x| x == "--vnet");
    // --v1: the first encoding (to compare)
    let enc = if a.iter().any(|x| x == "--v1") { vgc::search::vnet::Enc::V1 } else { vgc::search::vnet::Enc::V2 };
    a.retain(|x| x != "--vnet" && x != "--v1");
    let min_rating: Option<i64> = a.get(3).and_then(|s| s.parse().ok());
    let inp = std::io::BufReader::new(std::fs::File::open(&a[1]).unwrap());
    let mut out = std::io::BufWriter::new(std::fs::File::create(&a[2]).unwrap());
    let (mut rows, mut bad, mut skipped) = (0u64, 0u64, 0u64);
    let mut errs: std::collections::BTreeMap<String, u64> = Default::default();
    for line in inp.lines() {
        let line = line.unwrap();
        let v: serde_json::Value = match serde_json::from_str(&line) {
            Ok(v) => v,
            Err(_) => {
                bad += 1;
                continue;
            }
        };
        if let Some(min) = min_rating {
            let r = v["rating"].as_array().map(|r| r.iter().map(|x| x.as_i64().unwrap_or(0)).min().unwrap_or(0)).unwrap_or(0);
            if r < min {
                skipped += 1;
                continue;
            }
        }
        let pos = match from_json(&v["state"]) {
            Ok(p) => p,
            Err(e) => {
                *errs.entry(e.chars().take(50).collect()).or_default() += 1;
                bad += 1;
                continue;
            }
        };
        let b = &pos.battle;
        if b.ended || (0..2).any(|s| !(0..2).any(|k| b.is_active_alive(vgc::state::Pos::new(s, k)))) {
            skipped += 1;
            continue;
        }
        if vnet && b.sides[0].n > 4 {
            // the random formats: whole teams, the rows of `vgen` with WHOLE_TEAMS=1
            let mut x = vec![0f32; vgc::search::vnet::XROW6];
            vgc::search::vnet::encode_full6(b, enc, &mut x);
            let y: f32 = if v["winner"].as_i64() == Some(0) { 1.0 } else { 0.0 };
            out.write_all(&vgc::search::vnet::row_bytes(&[y, v["turn"].as_i64().unwrap_or(0) as f32], a[2].ends_with(".f16"))).unwrap();
            out.write_all(&vgc::search::vnet::row_bytes(&x, a[2].ends_with(".f16"))).unwrap();
            rows += 1;
            continue;
        }
        if vnet {
            let mut x = [0f32; vgc::search::vnet::XROW];
            vgc::search::vnet::encode_full(b, enc, &mut x);
            let y: f32 = if v["winner"].as_i64() == Some(0) { 1.0 } else { 0.0 };
            let t = v["turn"].as_i64().unwrap_or(0) as f32;
            out.write_all(&vgc::search::vnet::row_bytes(&[y, t], a[2].ends_with(".f16"))).unwrap();
            out.write_all(&vgc::search::vnet::row_bytes(&x, a[2].ends_with(".f16"))).unwrap();
            rows += 1;
            continue;
        }
        let (fa, fc) = side_pair(b);
        let y = if v["winner"].as_i64() == Some(0) { "1" } else { "0" };
        let mut s = format!("{y},{}", v["turn"].as_i64().unwrap_or(0));
        for x in fa.iter().chain(fc.iter()) {
            s.push_str(&format!(",{x:.4}"));
        }
        writeln!(out, "{s}").unwrap();
        rows += 1;
    }
    eprintln!("{}: {rows} rows, {bad} failed, {skipped} skipped", a[1]);
    for (e, n) in errs.iter().take(10) {
        eprintln!("  {n} x {e}");
    }
}
