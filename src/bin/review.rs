//! Game review: for each turn of a logged game (`tools/logs/ingest.js` records, one game or many), each player's
//! win chance before the turn, the engine's best choice, what the player did, and what it cost.
//!
//!   review IN.jsonl [ms=1500] [threads=4] [hp=0.9] [seed=1] [side=0|1] [game=ID] [--json]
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
use vgc::dex::dex;
use vgc::logmatch::match_act;
use vgc::position::from_json;
use vgc::search::{search_multi_with, SearchParams};
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::state::{Battle, Pos, RequestKind};

fn mon_name(b: &Battle, p: Pos) -> String {
    b.mon(p).map(|m| dex().sp(m.species).name.clone()).unwrap_or_else(|| "-".into())
}

/// A choice in words: "Raichu: Zap Cannon -> Kingambit (Mega); Kingambit: switch to Ceruledge".
fn describe(b: &Battle, side: usize, c: &Choice) -> String {
    let d = dex();
    let mut parts = vec![];
    for k in 0..2 {
        let p = Pos::new(side, k);
        if !b.is_active_alive(p) {
            continue;
        }
        let who = mon_name(b, p);
        let what = match c.slots[k] {
            SlotChoice::Pass => "pass".to_string(),
            SlotChoice::Switch(i) => format!("switch to {}", d.sp(b.sides[side].mons[i as usize].species).name),
            SlotChoice::Move { slot, target, mega } => {
                let m = b.m(p);
                let mv = if slot >= 4 { "Struggle".to_string() } else { d.mv(m.moves[slot as usize]).name.clone() };
                let tgt = match target {
                    t if t > 0 => format!(" -> {}", mon_name(b, Pos::new(1 - side, (t - 1) as usize))),
                    t if t < 0 => format!(" -> {}", mon_name(b, Pos::new(side, (-t - 1) as usize))),
                    _ => String::new(),
                };
                format!("{mv}{tgt}{}", if mega { " (Mega)" } else { "" })
            }
        };
        parts.push(format!("{who}: {what}"));
    }
    parts.join("; ")
}

fn verdict(loss: f32) -> &'static str {
    if loss >= 0.15 {
        "blunder"
    } else if loss >= 0.07 {
        "mistake"
    } else if loss >= 0.03 {
        "inaccuracy"
    } else {
        ""
    }
}

/// The player's actual choice for `side`, from the record's acts; None when a slot's act can't be told.
fn actual_choice(b: &Battle, side: usize, acts: &serde_json::Value) -> Option<Choice> {
    let mut c = Choice::PASS;
    let mut any = false;
    for k in 0..2 {
        if !b.is_active_alive(Pos::new(side, k)) {
            continue;
        }
        let act = &acts[side][k];
        if act.is_null() {
            return None;
        }
        let opts = b.slot_options(side, k, false);
        let i = match_act(b, side, k, &opts, act).ok()?;
        c.slots[k] = opts[i];
        any = true;
    }
    if any {
        Some(c)
    } else {
        None
    }
}

fn main() {
    let mut a: Vec<String> = std::env::args().collect();
    let json = a.iter().any(|x| x == "--json");
    a.retain(|x| x != "--json");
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
        let Ok(pos) = from_json(&v["state"]) else {
            eprintln!("{g} turn {}: state not read", v["turn"]);
            continue;
        };
        let b = &pos.battle;
        if b.ended || b.request != RequestKind::Move {
            continue;
        }
        if g != cur_game {
            cur_game = g.clone();
            totals.push((g.clone(), [0.0; 2], [0; 2], [[0; 3]; 2]));
            if !json {
                let winner = v["winner"].as_i64().unwrap_or(-1);
                println!("\n## {g}\n\nwinner: {}\n", if winner >= 0 { format!("p{}", winner + 1) } else { "?".into() });
                for s in 0..2 {
                    let names: Vec<String> =
                        (0..b.sides[s].n as usize).map(|i| dex().sp(b.sides[s].mons[i].species).name.clone()).collect();
                    println!("p{}: {}", s + 1, names.join(", "));
                }
                println!("\n| turn | player | p1 win% | played | loss | verdict | engine's choice |\n|---|---|---|---|---|---|---|");
            }
        }
        let turn = v["turn"].as_i64().unwrap_or(0);
        for s in 0..2usize {
            if only_side.map_or(false, |x| x != s) {
                continue;
            }
            let Some(act) = actual_choice(b, s, &v["acts"]) else { continue };
            let r = search_multi_with(std::slice::from_ref(b), s, &params, &[act]);
            let Some(ai) = r.choices.iter().position(|c| *c == act) else { continue };
            let (bi, &bv) = r.row_values.iter().enumerate().max_by(|x, y| x.1.partial_cmp(y.1).unwrap()).unwrap();
            let av = r.row_values[ai];
            let loss = (bv - av).max(0.0);
            let vd = verdict(loss);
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
                let o = serde_json::json!({
                    "g": g, "turn": turn, "side": s, "value": r.value, "p1_win": if s == 0 { r.eq_value } else { 1.0 - r.eq_value },
                    "played": describe(b, s, &act), "played_value": av, "played_policy": r.policy[ai],
                    "best": describe(b, s, &r.choices[bi]), "best_value": bv, "loss": loss, "verdict": vd,
                    "sims": r.sims,
                });
                println!("{o}");
            } else {
                let best = if bi == ai { "same".to_string() } else { describe(b, s, &r.choices[bi]) };
                println!(
                    "| {turn} | p{} | {:.0} | {} | {:.1} | {vd} | {best} |",
                    s + 1,
                    100.0 * if s == 0 { r.eq_value } else { 1.0 - r.eq_value },
                    describe(b, s, &act),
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
