//! Checks a game review's verdicts by playing them out: for each reviewed turn whose choice the review says cost at
//! least MIN_LOSS, plays the game on from that position N times with the choice that was made and N times with the
//! review's best choice (the reviewed side's choice forced on that turn; after it, and the other side throughout,
//! SPEC players), with the same seeds for both, and reports which won more often.
//!
//!   reviewcheck REVIEW.jsonl POSITIONS.jsonl [n=100] [spec=search:50] [them=SPEC] [max=40] [min_loss=0.15]
//!               [seed=1] [threads=4] [keep_same=0|1] [shuffle=1|0]
//!
//! To compare two reviews of the same turns (say, by two evaluations): `min_loss=0 keep_same=1 shuffle=0` on each,
//! the rows in the same order; turns where a review agrees with the player count as a gain of 0, and the seeds match
//! row by row, so the mean gain of each review's best choice over the played one is a paired comparison.
//!
//! REVIEW.jsonl: `review --json` output; POSITIONS.jsonl: the records it reviewed (`tools/logs/ingest.js`). A verdict
//! is confirmed when the best choice's win rate is above the played one's by more than two standard errors, refuted
//! when below by as much, unclear otherwise. One JSON line a checked turn on stdout, the summary on stderr.
use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use serde_json::{json, Value};
use vgc::position::from_json;
use vgc::review::describe;
use vgc::rng::Xoshiro;
use vgc::search::player::from_spec;
use vgc::state::Battle;
use vgc::sim::Ctx;

fn arg<T: std::str::FromStr>(a: &[String], k: &str, d: T) -> T {
    a.iter().find_map(|x| x.strip_prefix(&format!("{k}=")).and_then(|v| v.parse().ok())).unwrap_or(d)
}

/// The reviewed side's win rate over n games from `b` with its first choice forced (ties count half).
fn playouts(b: &Battle, side: usize, forced: vgc::sim::choice::Choice, n: usize, us: &str, them: &str, seed: u64, threads: usize) -> f64 {
    let wins = AtomicUsize::new(0);
    let next = AtomicUsize::new(0);
    std::thread::scope(|sc| {
        for _ in 0..threads {
            sc.spawn(|| loop {
                let g = next.fetch_add(1, Ordering::SeqCst);
                if g >= n {
                    break;
                }
                let s = seed * 1_000_003 + g as u64;
                let mut t = *b;
                let mut r = Xoshiro::new(s + 11);
                let mut cx = Ctx::new(&mut r);
                let mut pu = from_spec(us, 7 * s + 1);
                let mut pt = from_spec(them, 7 * s + 2);
                let other = pt.choose(&t, 1 - side);
                let mut cs = [forced, forced];
                cs[1 - side] = other;
                t.choose(&mut cx, cs);
                let mut steps = 0;
                while !t.ended && steps < 300 {
                    steps += 1;
                    let mut cs = [forced, forced];
                    cs[side] = pu.choose(&t, side);
                    cs[1 - side] = pt.choose(&t, 1 - side);
                    t.choose(&mut cx, cs);
                }
                let w = match t.winner {
                    Some(x) if x as usize == side => 2,
                    None => 1,
                    _ => 0,
                };
                wins.fetch_add(w, Ordering::SeqCst);
            });
        }
    });
    wins.load(Ordering::SeqCst) as f64 / (2.0 * n as f64)
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 3 {
        eprintln!("reviewcheck REVIEW.jsonl POSITIONS.jsonl [n=100] [spec=search:50] [them=SPEC] [max=40] [min_loss=0.15] [seed=1] [threads=4]");
        std::process::exit(2);
    }
    let n: usize = arg(&a, "n", 100);
    let us: String = arg(&a, "spec", "search:50".to_string());
    let them: String = arg(&a, "them", us.clone());
    let max: usize = arg(&a, "max", 40);
    let min_loss: f64 = arg(&a, "min_loss", 0.15);
    let seed: u64 = arg(&a, "seed", 1);
    let threads: usize = arg(&a, "threads", 4);
    let keep_same: u8 = arg(&a, "keep_same", 0);
    let shuffle: u8 = arg(&a, "shuffle", 1);
    let mut pos: HashMap<(String, i64), Value> = HashMap::new();
    for l in std::fs::read_to_string(&a[2]).expect("positions").lines() {
        if let Ok(v) = serde_json::from_str::<Value>(l) {
            let k = (v["g"].as_str().unwrap_or("").to_string(), v["turn"].as_i64().unwrap_or(-1));
            pos.insert(k, v);
        }
    }
    let mut rows: Vec<Value> = std::fs::read_to_string(&a[1])
        .expect("review")
        .lines()
        .filter_map(|l| serde_json::from_str::<Value>(l).ok())
        .filter(|r| (r["loss"].as_f64().unwrap_or(0.0) >= min_loss && r["same"] != json!(true)) || (keep_same == 1 && r["same"] == json!(true)))
        .collect();
    // a fixed shuffle, so `max` takes a sample across games rather than the first games' turns
    let mut r = Xoshiro::new(seed);
    for i in (1..rows.len()).rev().filter(|_| shuffle == 1) {
        let j = (r.next_u64() % (i as u64 + 1)) as usize;
        rows.swap(i, j);
    }
    rows.truncate(max);
    let tally = Mutex::new([0usize; 3]);
    let mut diffs = vec![];
    for (k, row) in rows.iter().enumerate() {
        let g = row["g"].as_str().unwrap_or("").to_string();
        let turn = row["turn"].as_i64().unwrap_or(-1);
        let side = row["side"].as_u64().unwrap_or(0) as usize;
        if row["same"] == json!(true) {
            // the review agrees with the player: nothing gained, nothing to play out
            diffs.push(0.0);
            println!("{}", json!({"g": g, "turn": turn, "side": side, "loss": 0.0, "played": row["played"], "diff": 0.0, "call": "same"}));
            continue;
        }
        let Some(v) = pos.get(&(g.clone(), turn)) else { continue };
        let Ok(p) = from_json(&v["state"]) else { continue };
        let b = p.battle;
        let legal = b.legal_choices(side, false);
        let find = |s: &str| legal.iter().copied().find(|c| describe(&b, side, c) == s);
        let (Some(played), Some(best)) = (find(row["played"].as_str().unwrap_or("")), find(row["best"].as_str().unwrap_or(""))) else {
            eprintln!("{g} turn {turn}: choice not found");
            continue;
        };
        let wp = playouts(&b, side, played, n, &us, &them, seed + k as u64, threads);
        let wb = playouts(&b, side, best, n, &us, &them, seed + k as u64, threads);
        let d = wb - wp;
        let se = ((wp * (1.0 - wp) + wb * (1.0 - wb)) / n as f64).sqrt().max(1e-9);
        let call = if d > 2.0 * se { 0 } else if d < -2.0 * se { 1 } else { 2 };
        tally.lock().unwrap()[call] += 1;
        diffs.push(d);
        let name = ["confirmed", "refuted", "unclear"][call];
        println!(
            "{}",
            json!({"g": g, "turn": turn, "side": side, "loss": row["loss"], "played": row["played"], "best": row["best"],
                   "played_win": wp, "best_win": wb, "diff": d, "call": name})
        );
        eprintln!("{}/{}: {g} turn {turn} side {side}: review -{:.1}, playouts played {:.3} best {:.3}", k + 1, rows.len(), row["loss"].as_f64().unwrap_or(0.0) * 100.0, wp, wb);
    }
    let t = tally.lock().unwrap();
    let m = if diffs.is_empty() { 0.0 } else { diffs.iter().sum::<f64>() / diffs.len() as f64 };
    let better = diffs.iter().filter(|d| **d > 0.0).count();
    eprintln!(
        "{} verdicts (loss >= {min_loss}), {n} playouts a choice ({us} / {them}): confirmed {}, refuted {}, unclear {}; best ahead in {better}; mean gain {:.3}",
        diffs.len(), t[0], t[1], t[2], m
    );
}
