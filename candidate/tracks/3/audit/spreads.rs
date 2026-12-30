//! spreads TURNS.jsonl GAMES.jsonl...: open sheets, the foe's team a real one with published stat points (index >= 100). How often does a drawn spread get wrong who is faster, or whether a move on the field knocks out?
//! spreads --items RAW.jsonl: closed sheets, how often a guessed world holds one item twice on a side.
use serde_json::Value;
use std::collections::BTreeMap;
use std::io::BufRead;
use vgc::position::from_json_sampled;
use vgc::rng::{FixedRng, Xoshiro};
use vgc::sim::Ctx;
use vgc::state::*;

fn lines(p: &str) -> impl Iterator<Item = Value> { std::io::BufReader::new(std::fs::File::open(p).unwrap()).lines().map(|l| serde_json::from_str(&l.unwrap()).unwrap()) }

/// Who is faster, per pair of actives; and per move on the field and target: 0 never knocks out, 1 on some rolls, 2 always (no critical hits, one hit).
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

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a[1] == "--items" {
        let (mut worlds, mut twice, mut sides) = (0u64, 0u64, 0u64);
        let mut r = Xoshiro::new(11);
        for v in lines(&a[2]) {
            if v["mode"] != "cts" || v["kind"] != "move" { continue; }
            for _ in 0..6 {
                let Ok(p) = from_json_sampled(&v["state"], Some(&mut r)) else { continue };
                let s = 1 - p.side;
                let items: Vec<_> = p.battle.sides[s].mons[..p.battle.sides[s].n as usize].iter().map(|m| m.item).filter(|&i| i != 0).collect();
                worlds += 1;
                sides += 1;
                if items.iter().enumerate().any(|(i, x)| items[..i].contains(x)) { twice += 1; }
            }
        }
        println!("closed sheets: {twice} of {worlds} guessed foe sides hold an item twice ({:.2} in 100); {} draws", 100.0 * twice as f64 / sides as f64, worlds);
        return;
    }
    let teams: BTreeMap<i64, Vec<i64>> = a[2..].iter().flat_map(|f| lines(f)).map(|g| (g["game"].as_i64().unwrap(), g["teams"].as_array().unwrap().iter().map(|x| x.as_i64().unwrap()).collect())).collect();
    let mut per: BTreeMap<i64, [f64; 4]> = BTreeMap::new(); // by game: decisions, any wrong, order wrong, knock-out wrong
    let mut r = Xoshiro::new(3);
    for v in lines(&a[1]) {
        if v["mode"] != "ots" || v["kind"] != "move" { continue; }
        let (g, view) = (v["game"].as_i64().unwrap(), v["view"].as_u64().unwrap() as usize);
        if teams[&g][1 - view] < 100 { continue; }
        let truth = facts(&from_json_sampled(&v["state"], None).unwrap().battle, view);
        let mut st = v["state"].clone();
        for p in st["sides"][1 - view]["pokemon"].as_array_mut().unwrap() { p.as_object_mut().unwrap().remove("sp"); }
        let e = per.entry(g).or_default();
        e[0] += 1.0;
        for _ in 0..20 {
            let x = facts(&from_json_sampled(&st, Some(&mut r)).unwrap().battle, view);
            let (o, k) = (x.0 != truth.0, x.1 != truth.1);
            e[1] += (o || k) as u8 as f64 / 20.0;
            e[2] += o as u8 as f64 / 20.0;
            e[3] += k as u8 as f64 / 20.0;
        }
    }
    let n: f64 = per.values().map(|e| e[0]).sum();
    let games = per.len() as f64;
    for (i, name) in [(1, "order or knock-out wrong"), (2, "who is faster wrong"), (3, "a knock-out class wrong")] {
        let p: f64 = per.values().map(|e| e[i]).sum::<f64>() / n;
        let se = (games / (games - 1.0) * per.values().map(|e| (e[i] - p * e[0]).powi(2)).sum::<f64>()).sqrt() / n;
        println!("{name}: {:.1} in 100 decisions [{:.1}, {:.1}]", 100.0 * p, 100.0 * (p - 1.96 * se), 100.0 * (p + 1.96 * se));
    }
    println!("{} decisions of {} games", n, games);
}
