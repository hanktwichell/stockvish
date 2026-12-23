//! Game review's core (the `review` binary and the WebAssembly build): for one turn of a logged game
//! (`tools/logs/ingest.js`'s record), each side's win chance, the engine's best choice, what the player did and what
//! it cost. See `src/bin/review.rs` for how the values are read.
use crate::dex::dex;
use crate::logmatch::match_act;
use crate::position::from_json;
use crate::search::{search_multi_with, SearchParams};
use crate::sim::choice::{Choice, SlotChoice};
use crate::state::{Battle, Pos, RequestKind};
use serde_json::{json, Value};

pub fn mon_name(b: &Battle, p: Pos) -> String {
    b.mon(p).map(|m| dex().sp(m.species).name.clone()).unwrap_or_else(|| "-".into())
}

/// A choice in words: "Raichu: Zap Cannon -> Kingambit (Mega); Kingambit: switch to Ceruledge".
pub fn describe(b: &Battle, side: usize, c: &Choice) -> String {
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

pub fn verdict(loss: f32) -> &'static str {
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
pub fn actual_choice(b: &Battle, side: usize, acts: &serde_json::Value) -> Option<Choice> {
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

/// The review of one record: a JSON object per side that chose (`only_side` to review one), with `g`, `turn`,
/// `side`, `p1_win` (player 1's win chance, both sides at equilibrium), `value` (the side's, against the
/// opponent's likely play), `played`, `played_value`, `best`, `best_value`, `loss`, `verdict`, `sims`, `rank` (the
/// played choice's rank among the `choices` searched, 1 = the top play), `slot_match` (per Pokémon that chose,
/// whether its action matches the top play's). Empty when the
/// record's state can't be read or nobody chose.
pub fn review_record(v: &Value, params: &SearchParams, only_side: Option<usize>) -> Vec<Value> {
    let mut out = vec![];
    let Ok(pos) = from_json(&v["state"]) else { return out };
    let b = &pos.battle;
    if b.ended || b.request != RequestKind::Move {
        return out;
    }
    let g = v["g"].as_str().unwrap_or("");
    let turn = v["turn"].as_i64().unwrap_or(0);
    for s in 0..2usize {
        if only_side.map_or(false, |x| x != s) {
            continue;
        }
        let Some(act) = actual_choice(b, s, &v["acts"]) else { continue };
        let r = search_multi_with(std::slice::from_ref(b), s, params, &[act]);
        let Some(ai) = r.choices.iter().position(|c| *c == act) else { continue };
        let (bi, &bv) = r.row_values.iter().enumerate().max_by(|x, y| x.1.partial_cmp(y.1).unwrap()).unwrap();
        let av = r.row_values[ai];
        let loss = (bv - av).max(0.0);
        // the played choice's rank among the searched choices (1: the engine's top play), and per Pokémon slot
        // whether it matches the top play (for agreement benchmarks)
        let rank = 1 + r.row_values.iter().filter(|x| **x > av).count();
        let slots: Vec<bool> = (0..2)
            .filter(|&k| b.is_active_alive(Pos::new(s, k)))
            .map(|k| act.slots[k] == r.choices[bi].slots[k])
            .collect();
        out.push(json!({
            "g": g, "turn": turn, "side": s, "value": r.value,
            "p1_win": if s == 0 { r.eq_value } else { 1.0 - r.eq_value },
            "played": describe(b, s, &act), "played_value": av, "played_policy": r.policy[ai],
            "best": describe(b, s, &r.choices[bi]), "best_value": bv, "same": bi == ai,
            "loss": loss, "verdict": verdict(loss), "sims": r.sims,
            "rank": rank, "choices": r.choices.len(), "slot_match": slots,
        }));
    }
    out
}

/// Each side's win chance before a record's turn, whether or not the log shows what it chose. `review_record` needs the
/// choice, so it leaves out the turns where a Pokémon fainted or was stopped before it moved: the ones that went badly.
/// Compare values with results on these, never on the reviewed turns alone.
pub fn value_record(v: &Value, params: &SearchParams, only_side: Option<usize>) -> Vec<Value> {
    let Ok(pos) = from_json(&v["state"]) else { return vec![] };
    let b = &pos.battle;
    if b.ended || b.request != RequestKind::Move {
        return vec![];
    }
    (0..2usize)
        .filter(|&s| only_side.map_or(true, |x| x == s))
        .map(|s| {
            let r = search_multi_with(std::slice::from_ref(b), s, params, &[]);
            json!({"g": v["g"].as_str().unwrap_or(""), "turn": v["turn"].as_i64().unwrap_or(0), "side": s, "value": r.value,
                "known": actual_choice(b, s, &v["acts"]).is_some()})
        })
        .collect()
}

/// The teams of a record's position, by species name (`[p1, p2]`).
pub fn teams(v: &Value) -> Option<[Vec<String>; 2]> {
    let pos = from_json(&v["state"]).ok()?;
    let b = &pos.battle;
    let names = |s: usize| (0..b.sides[s].n as usize).map(|i| dex().sp(b.sides[s].mons[i].species).name.clone()).collect();
    Some([names(0), names(1)])
}
