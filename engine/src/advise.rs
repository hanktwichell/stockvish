//! One decision for a caller that isn't the engine's command loop (the browser build, `wasm::vgc_best`): the
//! position JSON `harness/state.js` builds (as the `position` command takes it) in, the choice to play and what the
//! search thought of the alternatives out, as JSON.
use crate::position::{determinizations, from_json, team_choice_string};
use crate::rng::Xoshiro;
use crate::search::preview::preview_search;
use crate::search::{search_multi, SearchParams};
use crate::state::RequestKind;
use serde_json::{json, Value};

/// The decision for `state` after `ms` of search on `threads` threads. Moves: `{choice, policy: [[choice, p]...],
/// values: [[choice, win]...] (the `top` best by their value against the opponent's predicted play), value,
/// p1_win, sims, dets}`; team preview: `{choice, policy, value, p1_win, playouts}`. The choice is the likeliest of
/// the search's mix (`pick=max`, the stronger way to play: docs/ENGINE.md); `p1_win` is player 1's win chance.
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
    let dets = if cts { 4 } else { 2 };
    let mut boards = vec![*b];
    if dets > 1 {
        if let Ok(ps) = determinizations(state, dets, rng.next_u64()) {
            boards.extend(ps.into_iter().skip(1).filter(|q| q.battle.request == b.request).map(|q| q.battle));
        }
    }
    let params = SearchParams { time_ms: ms, deep: 0.5, threads, max_sims: 0, seed: rng.next_u64(), rollout: 0, tree_depth: 0, human };
    let r = search_multi(&boards, side, &params);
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
        vorder.iter().take(top).map(|&i| json!([b.choice_string(side, &r.choices[i]), round(r.row_values[i])])).collect();
    json!({"choice": b.choice_string(side, &r.best()), "policy": policy, "values": values, "value": round(r.value),
        "p1_win": round(to_p1(r.value)), "sims": r.sims, "dets": boards.len()})
}
