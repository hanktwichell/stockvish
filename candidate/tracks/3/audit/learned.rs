//! learned TURNS.jsonl GAMES.jsonl...: TURNS from `LEARN=... extract.js`. Open sheets, the foe's team a real one with published stat points (index >= 100). How often does a
//! drawn spread get wrong who is faster or whether a move knocks out: drawn as g3 draws it (a), and drawn from what infer.js has learned (b). Recovered = 1 - b/a.
use serde_json::Value;
use std::collections::BTreeMap;
use std::io::BufRead;
use vgc::position::from_json_sampled;
use vgc::rng::{FixedRng, Xoshiro};
use vgc::sim::Ctx;
use vgc::state::*;

const DRAWS: usize = 100;
const STATS: [&str; 6] = ["hp", "atk", "def", "spa", "spd", "spe"];

fn lines(p: &str) -> impl Iterator<Item = Value> { std::io::BufReader::new(std::fs::File::open(p).unwrap()).lines().map(|l| serde_json::from_str(&l.unwrap()).unwrap()) }

/// As in spreads.rs: who is faster, per pair of actives; and per move on the field and target: 0 never knocks out, 1 on some rolls, 2 always.
fn facts(b: &Battle, view: usize) -> (Vec<i32>, Vec<u8>) {
    let (mut order, mut ko) = (vec![], vec![]);
    let up = |s: usize| (0..2).map(move |k| Pos::new(s, k)).filter(|&p| b.is_active_alive(p)).collect::<Vec<_>>();
    for &a in &up(view) { for &f in &up(1 - view) { order.push((b.speed(a) as i64 - b.speed(f) as i64).signum() as i32); } }
    for s in [view, 1 - view] {
        for &a in &up(s) {
            for &t in &up(1 - s) {
                let m = *b.m(a);
                for &mv in &m.moves[..m.nmoves as usize] {
                    let dmg = |f: f64| { let mut c = *b; let mut r = FixedRng { f }; c.damage_of(&mut Ctx::new(&mut r), a, t, mv).unwrap_or(0) };
                    let (lo, hi, hp) = (dmg(0.999), dmg(0.05), b.m(t).hp as u32);
                    ko.push(if lo >= hp && lo > 0 { 2 } else if hi >= hp && hi > 0 { 1 } else { 0 });
                }
            }
        }
    }
    (order, ko)
}

/// The probability the sent sets give these stat points.
fn weight(sets: &Value, sp: &Value) -> f64 {
    sets.as_array().into_iter().flatten().filter(|s| STATS.iter().all(|k| s["sp"][k].as_u64() == sp[k].as_u64())).map(|s| s["w"].as_f64().unwrap()).sum()
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let teams: BTreeMap<i64, Vec<i64>> = a[2..].iter().flat_map(|f| lines(f)).map(|g| (g["game"].as_i64().unwrap(), g["teams"].as_array().unwrap().iter().map(|x| x.as_i64().unwrap()).collect())).collect();
    // by game: turns; a and b for "any wrong", "order", "knock-out"; ruled out; true points never listed
    let mut per: BTreeMap<i64, [f64; 9]> = BTreeMap::new();
    let (mut ra, mut rb) = (Xoshiro::new(3), Xoshiro::new(5));
    for v in lines(&a[1]) {
        if v["mode"] != "ots" || v["kind"] != "move" { continue; }
        let (g, view) = (v["game"].as_i64().unwrap(), v["view"].as_u64().unwrap() as usize);
        if teams[&g][1 - view] < 100 { continue; }
        let truth = facts(&from_json_sampled(&v["state"], None).unwrap().battle, view);
        let (mut plain, mut told) = (v["state"].clone(), v["state"].clone());
        let (mut out, mut unlisted) = (false, false);
        for p in plain["sides"][1 - view]["pokemon"].as_array_mut().unwrap() { p.as_object_mut().unwrap().remove("sp"); }
        for p in told["sides"][1 - view]["pokemon"].as_array_mut().unwrap() {
            let sp = p.as_object_mut().unwrap().remove("sp").unwrap();
            let id = p["baseSpecies"].as_str().unwrap().to_string();
            let (before, now) = (&v["prior"][&id], &v["learned"][&id]);
            assert!(now.as_array().is_some_and(|x| !x.is_empty()), "no learned sets for {id} in game {g}");
            if weight(before, &sp) < 0.001 { unlisted = true; } else if weight(now, &sp) < 0.001 { out = true; }
            p["sets"] = now.clone();
        }
        let e = per.entry(g).or_default();
        e[0] += 1.0;
        e[7] += out as u8 as f64;
        e[8] += unlisted as u8 as f64;
        for (st, r, at) in [(&plain, &mut ra, 1), (&told, &mut rb, 4)] {
            for _ in 0..DRAWS {
                let x = facts(&from_json_sampled(st, Some(&mut *r)).unwrap().battle, view);
                let (o, k) = (x.0 != truth.0, x.1 != truth.1);
                e[at] += (o || k) as u8 as f64 / DRAWS as f64;
                e[at + 1] += o as u8 as f64 / DRAWS as f64;
                e[at + 2] += k as u8 as f64 / DRAWS as f64;
            }
        }
    }
    let games = per.len() as f64;
    let sum = |i: usize| per.values().map(|e| e[i]).sum::<f64>();
    let n = sum(0);
    // a ratio of sums, its error by games
    let ratio = |top: usize, bottom: usize| { let q = sum(top) / sum(bottom); (q, (games / (games - 1.0) * per.values().map(|e| (e[top] - q * e[bottom]).powi(2)).sum::<f64>()).sqrt() / sum(bottom)) };
    for (i, name) in [(0, "order or knock-out"), (1, "who is faster"), (2, "a knock-out class")] {
        let ((pa, sa), (pb, sb), (q, sq)) = (ratio(1 + i, 0), ratio(4 + i, 0), ratio(4 + i, 1 + i));
        println!("{name} wrong: a {:.1} in 100 [{:.1}, {:.1}], b {:.1} [{:.1}, {:.1}], recovered {:.2} [{:.2}, {:.2}]", 100.0 * pa, 100.0 * (pa - 1.96 * sa), 100.0 * (pa + 1.96 * sa), 100.0 * pb, 100.0 * (pb - 1.96 * sb), 100.0 * (pb + 1.96 * sb), 1.0 - q, 1.0 - q - 1.96 * sq, 1.0 - q + 1.96 * sq);
    }
    let (p, s) = ratio(7, 0);
    println!("true points ruled out: {:.2} in 100 turns [{:.2}, {:.2}]; true points not listed before any evidence: {:.1} in 100 turns", 100.0 * p, 100.0 * (p - 1.96 * s).max(0.0), 100.0 * (p + 1.96 * s), 100.0 * sum(8) / n);
    println!("{n} turns of {games} games");
}
