//! One decision for a caller that isn't the engine's command loop (the browser build, `wasm::vgc_best`): the
//! position JSON `harness/state.js` builds (as the `position` command takes it) in, the choice to play and what the
//! search thought of the alternatives out, as JSON.
use crate::position::{determinizations, from_json, team_choice_string};
use crate::rng::Xoshiro;
use crate::search::preview::preview_search;
use crate::search::{search_multi_with, SearchParams};
use crate::state::RequestKind;
use serde_json::{json, Value};

/// The decision for `state` after `ms` of search on `threads` threads. Moves: `{choice, policy: [[choice, p]...],
/// values: [[choice, win]...] (the `top` best by their value against the opponent's predicted play), value,
/// p1_win, sims, dets}`; team preview: `{choice, policy, value, p1_win, playouts}`. The choice is the likeliest of
/// the search's mix (`pick=max`, the stronger way to play: docs/ENGINE.md); `p1_win` is player 1's win chance.
/// With `plays` in the state (choice strings), those of them that are legal are searched too, even where the candidates leave them
/// out (such as not Mega Evolving), and are in `values` even below `top`.
pub fn best(state: &Value, ms: u64, threads: usize, seed: u64, top: usize, human: f32) -> Value {
    let pos = match from_json(state) {
        Ok(p) => p,
        Err(e) => return json!({"error": e}),
    };
    let b = &pos.battle;
    let side = pos.side;
    let to_p1 = |v: f32| if side == 0 { v } else { 1.0 - v };
    let round = |x: f32| ((x as f64) * 1000.0).round() / 1000.0;
    let mut rng = Xoshiro::new(seed);
    if b.request == RequestKind::TeamPreview {
        let r = preview_search(b, side, ms, threads, rng.next_u64(), 3, human);
        let mut order: Vec<usize> = (0..r.options.len()).collect();
        order.sort_by(|&a, &c| r.policy[c].partial_cmp(&r.policy[a]).unwrap());
        let policy: Vec<Value> = order
            .iter()
            .filter(|&&i| r.policy[i] >= 0.01)
            .map(|&i| json!([team_choice_string(&pos, &r.options[i].0), round(r.policy[i])]))
            .collect();
        let choice = order.first().map(|&i| team_choice_string(&pos, &r.options[i].0)).unwrap_or_default();
        return json!({"choice": choice, "policy": policy, "value": round(r.value), "p1_win": round(to_p1(r.value)),
            "playouts": r.playouts});
    }
    let legal = b.legal_choices(side, false);
    if legal.len() == 1 {
        let c = b.choice_string(side, &legal[0]);
        return json!({"choice": c, "policy": [[c, 1.0]], "values": [], "forced": true});
    }
    let cts = state.get("cts").and_then(|x| x.as_bool()).unwrap_or(false);
    let dets = crate::position::guesses_wanted(b, if cts { 4 } else { 2 });
    let mut boards = vec![*b];
    if dets > 1 {
        if let Ok(ps) = determinizations(state, dets, rng.next_u64()) {
            boards.extend(ps.into_iter().skip(1).filter(|q| q.battle.request == b.request).map(|q| q.battle));
        }
    }
    let params = SearchParams { time_ms: ms, deep: 0.5, threads, max_sims: 0, seed: rng.next_u64(), rollout: 0, tree_depth: 0, human };
    // plays the caller wants valued though the search would leave them out (`plays`)
    let wanted: Vec<&str> = state.get("plays").and_then(|x| x.as_array()).map_or(vec![], |a| a.iter().filter_map(|x| x.as_str()).collect());
    let extra: Vec<_> = legal.iter().filter(|c| !wanted.is_empty() && wanted.contains(&b.choice_string(side, c).as_str())).copied().collect();
    let r = search_multi_with(&boards, side, &params, &extra);
    let mut order: Vec<usize> = (0..r.choices.len()).collect();
    order.sort_by(|&a, &c| r.policy[c].partial_cmp(&r.policy[a]).unwrap());
    let policy: Vec<Value> = order
        .iter()
        .filter(|&&i| r.policy[i] >= 0.01)
        .map(|&i| json!([b.choice_string(side, &r.choices[i]), round(r.policy[i])]))
        .collect();
    let mut vorder: Vec<usize> = (0..r.row_values.len().min(r.choices.len())).collect();
    vorder.sort_by(|&a, &c| r.row_values[c].partial_cmp(&r.row_values[a]).unwrap());
    let values: Vec<Value> =
        vorder.iter().enumerate().filter(|(k, &i)| *k < top || extra.contains(&r.choices[i])).map(|(_, &i)| json!([b.choice_string(side, &r.choices[i]), round(r.row_values[i])])).collect();
    json!({"choice": b.choice_string(side, &r.best()), "policy": policy, "values": values, "value": round(r.value),
        "p1_win": round(to_p1(r.value)), "sims": r.sims, "dets": boards.len()})
}

/// The human model's distribution over a side's choices, with no search (`wasm::vgc_policy`): `opp` false for the
/// player whose position this is, true for the opponent (closed sheets: its unknown sets filled from usage).
/// `{side: 0|1, policy: [[choice, p, label]...]}`, the `top` likeliest: `choice` is the Showdown string from that
/// side's view (switch numbers follow the battle's team order), `label` the same in words ("Fake Out 1, Tailwind",
/// "switch Incineroar"). Team preview: `[[team string, p]...]` for this side only.
pub fn policy(state: &Value, top: usize, opp: bool) -> Value {
    use crate::search::human::model;
    let pos = match from_json(state) {
        Ok(p) => p,
        Err(e) => return json!({"error": e}),
    };
    let Some(hm) = model() else { return json!({"error": "no human model"}) };
    let b = &pos.battle;
    let side = if opp { 1 - pos.side } else { pos.side };
    let round = |x: f32| ((x as f64) * 1000.0).round() / 1000.0;
    if b.request == RequestKind::TeamPreview {
        if opp {
            return json!({"error": "team preview: this side only"});
        }
        let opts = crate::search::preview::preview_options(b.sides[side].n as usize);
        let q = hm.preview_probs(b, side, &opts);
        let mut order: Vec<usize> = (0..opts.len()).collect();
        order.sort_by(|&a, &c| q[c].partial_cmp(&q[a]).unwrap());
        let pol: Vec<Value> = order.iter().take(top).map(|&i| json!([team_choice_string(&pos, &opts[i].0), round(q[i])])).collect();
        return json!({"side": side, "policy": pol});
    }
    let legal = b.legal_choices(side, false);
    let q = hm.joint_probs(b, side, &legal);
    let d = crate::dex::dex();
    let label = |c: &crate::sim::choice::Choice| -> String {
        use crate::sim::choice::SlotChoice;
        let parts: Vec<String> = (0..2)
            .filter_map(|slot| {
                let p = crate::state::Pos::new(side, slot);
                let m = b.mon(p)?;
                Some(match c.slots[slot] {
                    SlotChoice::Pass => "pass".to_string(),
                    SlotChoice::Switch(i) => format!("switch {}", d.sp(b.sides[side].mons[i as usize].species).name),
                    SlotChoice::Move { slot: ms, target, mega } => {
                        let mid = if ms >= 4 { crate::ids::ids().m_struggle } else { m.moves[ms as usize] };
                        let mut s = d.mv(mid).name.clone();
                        if target != 0 {
                            s += &format!(" {target}");
                        }
                        if mega {
                            s += " mega";
                        }
                        s
                    }
                })
            })
            .collect();
        parts.join(", ")
    };
    let mut order: Vec<usize> = (0..legal.len()).collect();
    order.sort_by(|&a, &c| q[c].partial_cmp(&q[a]).unwrap());
    let pol: Vec<Value> = order.iter().take(top).map(|&i| json!([b.choice_string(side, &legal[i]), round(q[i]), label(&legal[i])])).collect();
    json!({"side": side, "policy": pol})
}
