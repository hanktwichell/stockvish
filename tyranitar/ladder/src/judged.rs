//! `judged [net=A;B] [nodes=N] [every=1] [threads=4] [out=FILE.pos] TURNS.jsonl...`: how well the value networks tell who wins real games. TURNS is what the first
//! engine's `tools/logs/ingest.js` makes of game logs: a position a line, with the winner. Prints each judge's log loss, and against the first network a 95% range that
//! counts a game once, however many turns it had. `nodes` adds the value a search with the first network finds. $VGC_EVAL_WEIGHTS set: the first engine's network as well.
//! `out` writes the positions as inputs for `tools/train.py`, as `selfplay encode` does.
#[allow(dead_code)]
mod convert;
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use tyranitar::{net::{GF, MF, SF}, search::*, value::{read, Wide, IDS, PF}};
fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect(); let get = |k: &str| a.iter().find_map(|x| x.strip_prefix(k).and_then(|x| x.strip_prefix('=')).map(str::to_string)); let num = |k: &str, d: usize| get(k).map_or(d, |x| x.parse().unwrap());
    let nets: Vec<String> = get("net").map_or(vec![], |x| x.split(';').map(str::to_string).collect()); let mut judges = vec![tyranitar::value::judge_of(include_bytes!("../../data/value.net"))]; judges.extend(nets.iter().map(|f| tyranitar::value::judge(f)));
    let first = std::env::var("VGC_EVAL_WEIGHTS").ok().map(|f| vgc::search::vnet::VNet::from_json(&serde_json::from_str(&std::fs::read_to_string(f).unwrap()).unwrap()).unwrap()); let (nodes, every, threads, out) = (num("nodes", 0), num("every", 1), num("threads", 4), get("out"));
    let mut names = vec!["value.net".to_string()]; names.extend(nets.iter().map(|n| n.rsplit('/').next().unwrap().to_string())); if first.is_some() { names.push("the first engine's".into()); } if nodes > 0 { names.push(format!("a search of {nodes} positions")); }
    let mut file = out.as_ref().map(|f| std::io::BufWriter::new(std::fs::File::create(f).unwrap()));
    for f in a.iter().filter(|x| !x.contains('=')) {
        let text = std::fs::read_to_string(f).unwrap(); let mut had = HashSet::new(); let lines: Vec<&str> = text.lines().step_by(every).collect(); type Row = (String, usize, f64, Vec<f64>, Vec<i16>);
        let rows: Vec<Row> = std::thread::scope(|s| lines.chunks(lines.len().div_ceil(threads).max(1)).map(|l| { let (judges, first, out) = (&judges, &first, &out); s.spawn(move || { let mut r: Vec<Row> = vec![]; let mut x = Wide::default();
            for l in l { let v: Value = serde_json::from_str(l).unwrap(); let Some(w) = v["winner"].as_u64() else { continue }; let Ok(p) = vgc::position::from_json(&v["state"]) else { continue }; let (b, c) = convert::read(&p, 1); if b.over() { continue; }
                let y = 1.0 - w as f64; let mut q: Vec<f64> = judges.iter().map(|j| j.value(&b, &c) as f64).collect(); if let Some(n) = first { let z = n.value(&p.battle) as f64; q.push(z); }
                if nodes > 0 { let l = Limits { nodes, time: std::time::Duration::from_secs(100), ..LIMITS }; q.push(Search::new(&judges[0], &c, l, 1).run(&b).value as f64); }
                let mut words = vec![]; if out.is_some() { read(&b, &c, &mut x); let z = |v: &f32| (v * 100.0).round().clamp(-32000.0, 32000.0) as i16; let s = &x.base; words.extend(s.mon.iter().flatten().chain(s.side.iter().flatten()).chain(&s.field).chain(x.pair.iter().flatten().flatten().flatten()).map(z)); words.extend(x.ids.iter().flatten().map(|&i| i as i16)); words.extend(s.there.map(|t| t as i16)); words.extend([(y * 1000.0) as i16, 500]); assert_eq!(words.len(), MF * 8 + 2 * SF + GF + 32 * PF + 8 * IDS + 10); }
                r.push((v["g"].as_str().unwrap().to_string(), v["turn"].as_u64().unwrap_or(0) as usize, y, q, words)); } r }) }).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
        let rows: Vec<Row> = rows.into_iter().filter(|r| had.insert((r.0.clone(), r.1))).collect(); if let Some(o) = &mut file { use std::io::Write; for r in &rows { for w in &r.4 { o.write_all(&w.to_le_bytes()).unwrap(); } } }
        let loss = |q: f64, y: f64| { let q = q.clamp(0.002, 0.998); -(y * q.ln() + (1.0 - y) * (1.0 - q).ln()) }; let games = rows.iter().map(|r| &r.0).collect::<HashSet<_>>().len(); println!("{f}: {} positions of {games} games", rows.len());
        for (k, name) in names.iter().enumerate() {
            let mean = |ok: &dyn Fn(usize) -> bool| { let l: Vec<f64> = rows.iter().filter(|r| ok(r.1)).map(|r| loss(r.3[k], r.2)).collect(); l.iter().sum::<f64>() / l.len().max(1) as f64 }; let right = rows.iter().filter(|r| (r.3[k] > 0.5) == (r.2 > 0.5)).count() as f64 / rows.len() as f64;
            // the difference from the first judge, by game
            let mut by: HashMap<&str, f64> = HashMap::new(); for r in &rows { *by.entry(&r.0).or_default() += loss(r.3[k], r.2) - loss(r.3[0], r.2); } let d = by.values().sum::<f64>() / rows.len() as f64; let m = by.values().sum::<f64>() / games as f64; let e = 1.96 * by.values().map(|x| (x - m).powi(2)).sum::<f64>().sqrt() / rows.len() as f64;
            println!("  {name:32} loss {:.4}  right {:.1}%  turn 1 {:.4}  2-3 {:.4}  4-6 {:.4}  later {:.4}   {:+.4} ± {:.4}", mean(&|_| true), 100.0 * right, mean(&|t| t <= 1), mean(&|t| t == 2 || t == 3), mean(&|t| (4..7).contains(&t)), mean(&|t| t > 6), d, e); }
    }
}
