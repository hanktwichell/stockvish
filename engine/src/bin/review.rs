//! Game review: for each turn of a logged game (`tools/logs/ingest.js` records, one game or many), each player's
//! win chance before the turn, the engine's best choice, what the player did, and what it cost.
//!
//!   review IN.jsonl [ms=1500] [threads=4] [hp=0.9] [seed=1] [side=0|1] [game=ID] [--json | --values]
//!
//! With --values, only each side's win chance before every turn, as JSON lines, also where the log doesn't show the
//! choice (a review leaves those out, and they are mostly turns that went badly): for comparing it with results.
//!
//! Each side's turn is searched as the engine would play it (open sheets: the ingest's state knows both teams), with
//! the player's actual choice added to the candidates so it gets a value even when the search prunes it. The value
//! of a choice is its expected win chance against the opponent's final strategy (the equilibrium mixed with the
//! human policy, `hp`). The loss is the best choice's value minus the actual one's; a loss of 15 points or more is
//! a blunder, 7 a mistake, 3 an inaccuracy. Smaller ones are within the search's noise.
//!
//! The ingest's state is the four each player brought, known in hindsight: the review sees what neither player
//! saw at the time. Its HP is the log's percentages and its stat points are usage's, so damage rolls can be off by
//! a little.
use std::io::BufRead;
use vgc::review::{review_record, teams, value_record};
use vgc::search::SearchParams;

fn main() {
    let mut a: Vec<String> = std::env::args().collect();
    let json = a.iter().any(|x| x == "--json");
    let values = a.iter().any(|x| x == "--values");
    a.retain(|x| x != "--json" && x != "--values");
    let kv = |k: &str| a.iter().find_map(|x| x.strip_prefix(&format!("{k}=")).map(|v| v.to_string()));
    let ms: u64 = kv("ms").and_then(|v| v.parse().ok()).unwrap_or(1500);
    let threads: usize = kv("threads").and_then(|v| v.parse().ok()).unwrap_or(4);
    let hp: f32 = kv("hp").and_then(|v| v.parse().ok()).unwrap_or(0.9);
    let seed: u64 = kv("seed").and_then(|v| v.parse().ok()).unwrap_or(1);
    let only_side: Option<usize> = kv("side").and_then(|v| v.parse().ok());
    let only_game = kv("game");
    let params = SearchParams { time_ms: ms, deep: 0.5, threads, max_sims: 0, seed, rollout: 0, tree_depth: 0, human: hp };
    let inp = std::io::BufReader::new(std::fs::File::open(&a[1]).expect("input"));
    let mut cur_game = String::new();
    let mut totals: Vec<(String, [f32; 2], [u32; 2], [[u32; 3]; 2])> = vec![];
    for line in inp.lines() {
        let line = line.unwrap();
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&line) else { continue };
        let g = v["g"].as_str().unwrap_or("").to_string();
        if only_game.as_ref().map_or(false, |x| *x != g) {
            continue;
        }
        if values {
            for r in value_record(&v, &params, only_side) {
                println!("{r}");
            }
            continue;
        }
        let rows = review_record(&v, &params, only_side);
        if rows.is_empty() {
            continue;
        }
        if g != cur_game {
            cur_game = g.clone();
            totals.push((g.clone(), [0.0; 2], [0; 2], [[0; 3]; 2]));
            if !json {
                let winner = v["winner"].as_i64().unwrap_or(-1);
                println!("\n## {g}\n\nwinner: {}\n", if winner >= 0 { format!("p{}", winner + 1) } else { "?".into() });
                if let Some(t) = teams(&v) {
                    for (s, names) in t.iter().enumerate() {
                        println!("p{}: {}", s + 1, names.join(", "));
                    }
                }
                println!("\n| turn | player | p1 win% | played | loss | verdict | engine's choice |\n|---|---|---|---|---|---|---|");
            }
        }
        for o in rows {
            let s = o["side"].as_u64().unwrap_or(0) as usize;
            let loss = o["loss"].as_f64().unwrap_or(0.0) as f32;
            let vd = o["verdict"].as_str().unwrap_or("");
            let t = totals.last_mut().unwrap();
            t.1[s] += loss;
            t.2[s] += 1;
            match vd {
                "blunder" => t.3[s][0] += 1,
                "mistake" => t.3[s][1] += 1,
                "inaccuracy" => t.3[s][2] += 1,
                _ => {}
            }
            if json {
                println!("{o}");
            } else {
                let best = if o["same"].as_bool().unwrap_or(false) { "same" } else { o["best"].as_str().unwrap_or("") };
                println!(
                    "| {} | p{} | {:.0} | {} | {:.1} | {vd} | {best} |",
                    o["turn"],
                    s + 1,
                    100.0 * o["p1_win"].as_f64().unwrap_or(0.5),
                    o["played"].as_str().unwrap_or(""),
                    100.0 * loss
                );
            }
        }
    }
    if !json {
        for (g, loss, n, counts) in &totals {
            println!("\n{g}:");
            for s in 0..2 {
                println!(
                    "  p{}: {} turns, average loss {:.1} points, {} blunders, {} mistakes, {} inaccuracies",
                    s + 1,
                    n[s],
                    100.0 * loss[s] / n[s].max(1) as f32,
                    counts[s][0],
                    counts[s][1],
                    counts[s][2]
                );
            }
        }
    }
}
