//! The evaluation's fairness to each kind of choice: for each logged turn whose two choices both match, the value of
//! the pair really played (simulated K times, then the evaluation), beside the evaluation of the turn's start. Join
//! with the next turn's row or the game's result to see whether turns with, say, a Protect are priced right. Unlike
//! `review`'s losses, this has no assumption about how the other side plays.
//!
//!   paircheck RECORDS.jsonl [K=64] [--hp]
//!
//! One JSON line a turn: g, turn, v (p1's evaluation at its start), pair (p1's value after the real choices).
//! With --hp also, per side and Pokémon (`names`), the mean HP share and the chance of a running Protect counter
//! after the simulated turn.
use std::io::BufRead;
use vgc::logmatch::match_act;
use vgc::position::from_json;
use vgc::dex::dex;
use vgc::rng::Xoshiro;
use vgc::search::{advance, eval::evaluate, value_pair};
use vgc::sim::Ctx;
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::state::{Battle, Pos};

fn real(b: &Battle, o: usize, acts: &serde_json::Value) -> Option<Choice> {
    let mut slots = [SlotChoice::Pass; 2];
    for k in 0..2 {
        let opts = b.slot_options(o, k, false);
        if opts.is_empty() {
            continue;
        }
        slots[k] = opts[0];
        if opts.len() >= 2 && b.is_active_alive(Pos::new(o, k)) {
            slots[k] = opts[match_act(b, o, k, &opts, &acts[o][k]).ok()?];
        }
    }
    b.legal_choices(o, false).iter().find(|c| c.slots == slots).copied()
}

fn main() {
    let mut a: Vec<String> = std::env::args().skip(1).collect();
    let hp = a.iter().any(|x| x == "--hp");
    a.retain(|x| x != "--hp");
    let k: u32 = a.get(1).map_or(64, |x| x.parse().unwrap());
    for (i, line) in std::io::BufReader::new(std::fs::File::open(&a[0]).unwrap()).lines().enumerate() {
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&line.unwrap()) else { continue };
        let Ok(p) = from_json(&v["state"]) else { continue };
        let b = p.battle;
        if b.ended {
            continue;
        }
        let pair = match (real(&b, 0, &v["acts"]), real(&b, 1, &v["acts"])) {
            (Some(x), Some(y)) => Some(value_pair(&b, 0, x, y, k, i as u64 * 7919 + 1)),
            _ => None,
        };
        let mut o = serde_json::json!({"g": v["g"], "turn": v["turn"], "v": evaluate(&b), "pair": pair});
        if let (true, Some(x), Some(y)) = (hp, real(&b, 0, &v["acts"]), real(&b, 1, &v["acts"])) {
            let mut rng = Xoshiro::new(i as u64 * 104_729 + 3);
            let mut sum = [[0f64; 6]; 2];
            let mut stall = [[0f64; 6]; 2];
            for _ in 0..k {
                let mut t = b;
                advance(&mut t, &mut Ctx::new(&mut rng), [x, y]);
                for s in 0..2 {
                    for m in 0..t.sides[s].n as usize {
                        let q = &t.sides[s].mons[m];
                        sum[s][m] += q.hp as f64 / q.maxhp.max(1) as f64 / k as f64;
                        stall[s][m] += (q.vol.stall_counter > 1) as u8 as f64 / k as f64;
                    }
                }
            }
            o["hp"] = serde_json::json!(sum);
            o["stall"] = serde_json::json!(stall);
            o["names"] = serde_json::json!([0, 1].map(|s| {
                let sd = &b.sides[s];
                sd.mons[..sd.n as usize].iter().map(|m| dex().sp(m.base_species).name.to_string()).collect::<Vec<_>>()
            }));
        }
        println!("{o}");
    }
}
